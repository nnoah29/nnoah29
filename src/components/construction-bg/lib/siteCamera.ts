import { WORLD_H, WORLD_W, clamp } from './siteSimulation';

export interface CameraTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  cameraX: number; // Left edge of visible window in world coords
  visibleWorldW: number;
  maxCameraX: number;
  progress: number; // Normalized 0..1 position across pan range
}

export interface CameraState {
  phase: number; // Continuous time in seconds for ping-pong curve
  x: number; // Current smoothed camera left X in world coords
  targetX: number | null; // Optional manual/focus target X in world coords
  dragging: boolean;
  autoPan: boolean;
  cycleDuration: number; // Seconds for a full left -> right -> left round trip
  dwellFraction: number; // Fraction of each half-cycle spent resting smoothly at edges
}

/**
 * Smooth S-curve easing (zero slope and zero jerk at endpoints) using a
 * cosine-blended quintic smoothstep: feels like a motorized cinema dolly.
 */
export function fluidEaseInOut(u: number): number {
  const t = clamp(u, 0, 1);
  // Quintic smoothstep: 6t^5 - 15t^4 + 10t^3
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Evaluates a continuous left <-> right <-> left camera travel curve
 * returning a normalized pan position in [0, 1] with gentle endpoint dwells.
 */
export function evaluateCameraCurve(
  phaseSeconds: number,
  cycleDuration = 34,
  dwellFraction = 0.08
): number {
  const safeDuration = Math.max(1, cycleDuration);
  const half = safeDuration / 2;
  const mod = ((phaseSeconds % safeDuration) + safeDuration) % safeDuration;
  const goingRight = mod <= half;
  const localT = goingRight ? mod / half : (mod - half) / half;

  const d = clamp(dwellFraction, 0, 0.35);
  const span = 1 - 2 * d;

  let eased = 0;
  if (localT <= d) {
    eased = 0;
  } else if (localT >= 1 - d) {
    eased = 1;
  } else {
    eased = fluidEaseInOut((localT - d) / span);
  }

  return goingRight ? eased : 1 - eased;
}

export function createInitialCameraState(): CameraState {
  return {
    phase: 0,
    x: 0,
    targetX: null,
    dragging: false,
    autoPan: true,
    cycleDuration: 34,
    dwellFraction: 0.08,
  };
}

/**
 * Computes the height-fitted viewport transform for the 64:10 panorama
 * stretched beyond screen edges when viewport is narrower than 64:10.
 */
export function computeCameraTransform(
  viewW: number,
  viewH: number,
  desiredCameraX: number
): CameraTransform {
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);
  // Always fill height (or width on ultra-wide monitors > 64:10) with zero distortion
  const scale = Math.max(safeH / WORLD_H, safeW / WORLD_W);
  const visibleWorldW = safeW / scale;
  const maxCameraX = Math.max(0, WORLD_W - visibleWorldW);
  const cameraX = clamp(desiredCameraX, 0, maxCameraX);

  const drawH = WORLD_H * scale;
  const offsetY = (safeH - drawH) / 2;
  const offsetX = -cameraX * scale;
  const progress = maxCameraX > 0 ? cameraX / maxCameraX : 0.5;

  return {
    scale,
    offsetX,
    offsetY,
    cameraX,
    visibleWorldW,
    maxCameraX,
    progress,
  };
}

/**
 * Advances the camera state smoothly along the fluid dolly curve or glides
 * toward an explicit focus/manual target.
 */
export function stepCamera(
  cam: CameraState,
  dt: number,
  maxCameraX: number,
  paused: boolean,
  speed: number
): void {
  if (maxCameraX <= 0) {
    cam.x = 0;
    return;
  }

  if (cam.dragging) {
    cam.x = clamp(cam.x, 0, maxCameraX);
    return;
  }

  if (cam.targetX !== null) {
    const goal = clamp(cam.targetX, 0, maxCameraX);
    const lerp = 1 - Math.exp(-Math.min(dt, 0.05) * 4.5);
    cam.x += (goal - cam.x) * lerp;
    return;
  }

  if (cam.autoPan && !paused) {
    const safeDt = Math.min(dt, 0.05) * speed;
    cam.phase += safeDt;
    const goal = evaluateCameraCurve(cam.phase, cam.cycleDuration, cam.dwellFraction) * maxCameraX;
    // Soft low-pass follow so resuming after drag or crane focus never snaps
    const lerp = 1 - Math.exp(-Math.min(dt, 0.05) * 5.2);
    cam.x += (goal - cam.x) * lerp;
  }

  cam.x = clamp(cam.x, 0, maxCameraX);
}

/**
 * Finds a curve phase near the given normalized progress so resuming auto-pan
 * after a user drag continues seamlessly from the user's position.
 */
export function syncPhaseToProgress(
  progress: number,
  cycleDuration = 34,
  dwellFraction = 0.08
): number {
  const p = clamp(progress, 0, 1);
  const half = cycleDuration / 2;
  const d = clamp(dwellFraction, 0, 0.35);
  const span = 1 - 2 * d;

  // Binary search inverse of fluidEaseInOut on [0, 1]
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (fluidEaseInOut(mid) < p) lo = mid;
    else hi = mid;
  }
  const u = (lo + hi) / 2;
  return (d + u * span) * half;
}
