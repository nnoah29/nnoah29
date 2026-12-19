import { CameraTransform, computeCameraTransform } from './siteCamera';
import {
  GROUND_Y,
  WORLD_H,
  WORLD_W,
  clamp,
  getCraneHookPosition,
  getSiteFloorTopY,
  getStageForProgress,
} from './siteSimulation';
import {
  BuildingSiteConfig,
  ControlMode,
  CraneLoadType,
  CraneState,
  SelectedEntity,
  SiteState,
  TruckState,
  WorkerState,
} from './siteTypes';

const INK = '#111318';
const inkAlpha = (a: number) => `rgba(17, 19, 24, ${a})`;

export interface RenderOptions {
  showGrid: boolean;
  showLabels: boolean;
  activeMode: ControlMode;
  selected: SelectedEntity | null;
  hoveredId: string | null;
  cameraX?: number;
}

export type ViewportTransform = CameraTransform;

/**
 * Exact 64:10 height-fitted transform (extends off-screen on narrower viewports).
 */
export function computeViewportTransform(
  width: number,
  height: number,
  cameraX = 0
): ViewportTransform {
  return computeCameraTransform(width, height, cameraX);
}

export function screenToWorld(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  transform: ViewportTransform
): { x: number; y: number } {
  return {
    x: (clientX - rect.left - transform.offsetX) / transform.scale,
    y: (clientY - rect.top - transform.offsetY) / transform.scale,
  };
}

export function renderSite(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: SiteState,
  options: RenderOptions
): ViewportTransform {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const tf = computeCameraTransform(width, height, options.cameraX ?? 0);
  ctx.translate(tf.offsetX, tf.offsetY);
  ctx.scale(tf.scale, tf.scale);

  if (options.showGrid) {
    drawDraftingGrid(ctx, WORLD_W, WORLD_H);
  }

  // 1. Sky, faint PCB/5G/cloud tech silhouettes, drifting clouds & autonomous drones
  drawSkyAndHorizon(ctx, state);

  // 2. Ground line, earth cut hatch, trench, haul road & animated fiber backbone
  drawGroundAndRoad(ctx, state);

  // 3. The 3 computing poles (Poste Logiciel, Cluster Serveurs, Moteur IA)
  for (const site of state.sites) {
    drawBuildingSite(ctx, site, state);
  }

  // 3b. Inter-site tech monuments (Git totem, SQL DB stack, CPU microchip, fiber spool)
  drawTechMonuments(ctx, state, options);

  // 4. Site cabin & stationary equipment
  drawSiteCabin(ctx, options);
  drawConcreteMixer(ctx, state, options);
  drawRoller(
    ctx,
    state,
    options.selected?.id === 'roller' || options.hoveredId === 'roller'
  );
  drawForklift(
    ctx,
    state,
    options.selected?.id === 'forklift' || options.hoveredId === 'forklift'
  );

  // 5. All 4 lattice tower cranes
  for (const crane of state.cranes) {
    const highlighted =
      options.activeMode === crane.id ||
      options.selected?.id === crane.id ||
      options.hoveredId === crane.id;
    drawCrane(ctx, crane, highlighted);
  }

  // 6. Front scaffolding on Zone A and Zone B
  drawSiteScaffolding(ctx, state.sites[0], state.progress);
  drawSiteScaffolding(ctx, state.sites[1], state.progress);

  // 7. Excavator digging Zone C trench
  drawExcavator(
    ctx,
    state,
    options.selected?.id === 'excavator' || options.hoveredId === 'excavator'
  );

  // 8. Minimal 3 crisp workers
  for (const w of state.workers) {
    if (state.progress < w.minProgress) continue;
    const isHighlighted = options.selected?.id === w.id || options.hoveredId === w.id;
    drawWorker(ctx, w, state.time, isHighlighted);
  }

  // 9. Foreground fleet: 5 trucks on a dedicated two-lane haul road (back lane first)
  const backLane = state.trucks.filter((t) => t.dir === -1);
  const frontLane = state.trucks.filter((t) => t.dir === 1);
  for (const truck of backLane) {
    const isHighlighted = options.selected?.id === truck.id || options.hoveredId === truck.id;
    drawTruck(ctx, truck, GROUND_Y + 18, isHighlighted);
  }
  for (const truck of frontLane) {
    const isHighlighted = options.selected?.id === truck.id || options.hoveredId === truck.id;
    drawTruck(ctx, truck, GROUND_Y + 30, isHighlighted);
  }

  // 10. Particles (welding sparks & crisp outlined vector exhaust/dust puffs)
  drawParticles(ctx, state);

  // 11. Optional architectural French legends
  if (options.showLabels) {
    drawArchitecturalLabels(ctx, state);
  }

  ctx.restore();
  return tf;
}

function drawDraftingGrid(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const minor = Math.max(12, Math.round(height / 20));
  const major = minor * 4;
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = inkAlpha(0.05);
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += minor) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = 0; y < height; y += minor) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.strokeStyle = inkAlpha(0.1);
  for (let x = 0; x < width; x += major) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = 0; y < height; y += major) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawSkyAndHorizon(ctx: CanvasRenderingContext2D, state: SiteState): void {
  ctx.save();

  // Whisper-light PCB circuit traces rising across the background horizon gaps
  ctx.strokeStyle = inkAlpha(0.14);
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.1;
  const traces: Array<Array<[number, number]>> = [
    [[868, GROUND_Y], [868, GROUND_Y - 64], [902, GROUND_Y - 98], [902, GROUND_Y - 142]],
    [[918, GROUND_Y], [918, GROUND_Y - 82], [952, GROUND_Y - 116]],
    [[1060, GROUND_Y], [1060, GROUND_Y - 58], [1096, GROUND_Y - 94], [1096, GROUND_Y - 134]],
    [[1992, GROUND_Y], [1992, GROUND_Y - 76], [2024, GROUND_Y - 108], [2024, GROUND_Y - 150]],
    [[2088, GROUND_Y], [2088, GROUND_Y - 60], [2122, GROUND_Y - 94]],
    [[2260, GROUND_Y], [2260, GROUND_Y - 64], [2290, GROUND_Y - 94], [2290, GROUND_Y - 140]],
    [[2926, GROUND_Y], [2926, GROUND_Y - 72], [2962, GROUND_Y - 108]],
  ];
  for (const path of traces) {
    ctx.beginPath();
    ctx.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i][0], path[i][1]);
    }
    ctx.stroke();
    const end = path[path.length - 1];
    ctx.beginPath();
    ctx.arc(end[0], end[1], 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Faint 5G / telemetry relay antenna masts (corridor A<->B and far right)
  drawAntennaMast(ctx, 1122, GROUND_Y - 138, state.time, 0.22);
  drawAntennaMast(ctx, 3145, GROUND_Y - 156, state.time + 1.4, 0.36);

  // Subtle dashed cloud-computing uplink risers from Server Cluster & AI Core
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = inkAlpha(0.16);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1570, GROUND_Y - 254);
  ctx.lineTo(1570, 62);
  ctx.moveTo(2705, GROUND_Y - 140);
  ctx.lineTo(2705, 68);
  ctx.stroke();
  ctx.setLineDash([]);
  // Small moving uplink dots toward the cloud nodes
  ctx.fillStyle = inkAlpha(0.45);
  const up1 = (state.time * 0.45) % 1;
  const up2 = (state.time * 0.55 + 0.4) % 1;
  ctx.beginPath();
  ctx.arc(1570, GROUND_Y - 254 - up1 * (GROUND_Y - 316), 2.2, 0, Math.PI * 2);
  ctx.arc(2705, GROUND_Y - 140 - up2 * (GROUND_Y - 208), 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Faint cloud-node hexagonal mesh silhouette between Zone B & C
  drawHexClusterSilhouette(ctx, 2068, GROUND_Y - 118, 0.14);

  // Minimal hairline SVG clouds with faint circuit node dots inside
  ctx.strokeStyle = inkAlpha(0.26);
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < state.clouds.length; i++) {
    const c = state.clouds[i];
    ctx.beginPath();
    ctx.moveTo(c.x - c.width * 0.42, c.y);
    ctx.bezierCurveTo(
      c.x - c.width * 0.48,
      c.y - c.height * 0.72,
      c.x - c.width * 0.16,
      c.y - c.height * 0.9,
      c.x - c.width * 0.04,
      c.y - c.height * 0.56
    );
    ctx.bezierCurveTo(
      c.x + c.width * 0.08,
      c.y - c.height * 1.15,
      c.x + c.width * 0.36,
      c.y - c.height * 0.85,
      c.x + c.width * 0.34,
      c.y - c.height * 0.3
    );
    ctx.quadraticCurveTo(c.x + c.width * 0.5, c.y - c.height * 0.2, c.x + c.width * 0.44, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle cloud-infra node link inside alternate clouds
    if (i % 2 === 1) {
      ctx.strokeStyle = inkAlpha(0.18);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(c.x - 16, c.y - 8);
      ctx.lineTo(c.x, c.y - 14);
      ctx.lineTo(c.x + 16, c.y - 8);
      ctx.stroke();
      for (const nx of [c.x - 16, c.x, c.x + 16]) {
        const ny = nx === c.x ? c.y - 14 : c.y - 8;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(nx, ny, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = inkAlpha(0.26);
      ctx.lineWidth = 1.2;
    }
  }

  // Autonomous quadcopter drones gliding across the sky (replaces plain birds)
  for (const d of state.birds) {
    const bob = Math.sin(d.wingPhase * 0.6) * 2.2;
    const sc = d.scale * 1.15;
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.scale(sc, sc);
    ctx.strokeStyle = inkAlpha(0.7);
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 1.15;
    // Frame crossbar & skids
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, -4);
    ctx.moveTo(10, 0);
    ctx.lineTo(10, -4);
    // Spinning rotors
    const rotorW = 4.5 + Math.sin(state.time * 28 + d.wingPhase) * 2.5;
    ctx.moveTo(-10 - rotorW, -4);
    ctx.lineTo(-10 + rotorW, -4);
    ctx.moveTo(10 - rotorW, -4);
    ctx.lineTo(10 + rotorW, -4);
    ctx.stroke();
    // Body pod
    ctx.beginPath();
    ctx.roundRect(-4.5, -2.5, 9, 5, 1.5);
    ctx.fill();
    ctx.stroke();
    // Tiny blinking sensor pip
    if (Math.sin(state.time * 5 + d.wingPhase) > 0) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 4.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle vertical binary datum column etched softly behind sky margins
  ctx.fillStyle = inkAlpha(0.12);
  ctx.font = '500 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('0x4F 1011', 22, 34);
  ctx.fillText('0xA2 0100', 22, 46);
  ctx.textAlign = 'right';
  ctx.fillText('64:10', WORLD_W - 22, 34);

  ctx.restore();
}

function drawAntennaMast(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  time: number,
  alpha: number
): void {
  ctx.save();
  ctx.strokeStyle = inkAlpha(alpha);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x - 10, GROUND_Y);
  ctx.lineTo(x, topY);
  ctx.lineTo(x + 10, GROUND_Y);
  for (let y = GROUND_Y - 22; y > topY + 20; y -= 24) {
    const t = (GROUND_Y - y) / (GROUND_Y - topY);
    const hw = 10 * (1 - t);
    ctx.moveTo(x - hw, y);
    ctx.lineTo(x + hw, y);
  }
  ctx.stroke();

  // Pulsing radio wave arcs
  const pulse = (time * 0.9) % 1;
  for (let r = 0; r < 2; r++) {
    const rad = 8 + ((pulse + r * 0.5) % 1) * 26;
    const waveAlpha = alpha * (1 - ((pulse + r * 0.5) % 1)) * 1.4;
    ctx.strokeStyle = inkAlpha(waveAlpha);
    ctx.beginPath();
    ctx.arc(x, topY, rad, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }

  ctx.fillStyle = Math.sin(time * 3.5) > 0 ? inkAlpha(alpha + 0.35) : '#FFFFFF';
  ctx.strokeStyle = inkAlpha(alpha + 0.25);
  ctx.beginPath();
  ctx.arc(x, topY, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHexClusterSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  alpha: number
): void {
  const offsets = [
    [0, 0],
    [-26, -15],
    [26, -15],
    [-26, 15],
    [26, 15],
  ];
  ctx.save();
  ctx.strokeStyle = inkAlpha(alpha);
  ctx.lineWidth = 1;
  for (const [ox, oy] of offsets) {
    const x = cx + ox;
    const y = cy + oy;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = x + Math.cos(a) * 13;
      const py = y + Math.sin(a) * 13;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGroundAndRoad(ctx: CanvasRenderingContext2D, state: SiteState): void {
  ctx.save();
  // Continuous two-lane haul road deck in front of all 3 sites (GROUND_Y+4..GROUND_Y+34)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, GROUND_Y + 4, 2942, 30);

  // Subtle dashed lane divider separating westbound (back) and eastbound (front) trucks
  ctx.setLineDash([20, 18]);
  ctx.strokeStyle = inkAlpha(0.32);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 21);
  ctx.lineTo(2934, GROUND_Y + 21);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sub-surface architectural cut hatch below the haul road
  ctx.strokeStyle = inkAlpha(0.11);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let x = -40; x < WORLD_W + 60; x += 22) {
    ctx.moveTo(x, GROUND_Y + 35);
    ctx.lineTo(x - 36, WORLD_H);
  }
  ctx.stroke();

  // Horizontal stratum rules inside the compact 64:10 underground cutaway
  ctx.strokeStyle = inkAlpha(0.14);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 52);
  ctx.lineTo(WORLD_W, GROUND_Y + 52);
  ctx.moveTo(0, GROUND_Y + 66);
  ctx.lineTo(WORLD_W, GROUND_Y + 66);
  ctx.stroke();

  // --- Underground Layer 1: Fiber-Optic Backbone (GROUND_Y + 45) ---
  ctx.save();
  const fiberY = GROUND_Y + 45;
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = inkAlpha(0.55);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(118, fiberY);
  ctx.lineTo(2958, fiberY);
  for (const rx of [130, 620, 985, 1570, 2193, 2705]) {
    ctx.moveTo(rx, fiberY);
    ctx.lineTo(rx, GROUND_Y + 34);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  for (const rx of [130, 620, 985, 1570, 2193, 2705]) {
    ctx.fillRect(rx - 3.5, fiberY - 3.5, 7, 7);
    ctx.strokeRect(rx - 3.5, fiberY - 3.5, 7, 7);
  }

  // Animated monochrome data packets travelling bidirectionally along the fiber backbone
  ctx.fillStyle = INK;
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const raw = (state.time * 0.14 + i * (1 / 12)) % 1;
    const t = dir === 1 ? raw : 1 - raw;
    const px = 118 + t * (2954 - 118);
    ctx.fillRect(px - 3, fiberY - 2, 6, 4);
  }
  ctx.restore();

  // --- Underground Layer 2: Liquid Cooling Loop (GROUND_Y + 59) ---
  ctx.save();
  const coolY = GROUND_Y + 59;
  const utilityEndX = 3145;
  ctx.strokeStyle = inkAlpha(0.62);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(118, coolY - 2.5);
  ctx.lineTo(utilityEndX, coolY - 2.5);
  ctx.moveTo(118, coolY + 2.5);
  ctx.lineTo(utilityEndX, coolY + 2.5);
  ctx.moveTo(118, coolY - 2.5);
  ctx.lineTo(118, coolY + 2.5);
  ctx.moveTo(utilityEndX, coolY - 2.5);
  ctx.lineTo(utilityEndX, coolY + 2.5);
  for (const rx of [620, 985, 1570, 2193, 2705]) {
    ctx.moveTo(rx - 2, coolY - 2.5);
    ctx.lineTo(rx - 2, GROUND_Y + 34);
    ctx.moveTo(rx + 2, coolY - 2.5);
    ctx.lineTo(rx + 2, GROUND_Y + 34);
  }
  // Right-side riser into the 5G relay mast
  ctx.moveTo(utilityEndX - 2, coolY - 2.5);
  ctx.lineTo(utilityEndX - 2, GROUND_Y);
  ctx.moveTo(utilityEndX + 2, coolY - 2.5);
  ctx.lineTo(utilityEndX + 2, GROUND_Y);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(119, coolY - 2, utilityEndX - 120, 4);

  const flowOff = (state.time * 42) % 140;
  ctx.strokeStyle = inkAlpha(0.62);
  ctx.lineWidth = 0.95;
  for (let fx = 140 + flowOff; fx < utilityEndX - 16; fx += 140) {
    ctx.beginPath();
    ctx.moveTo(fx - 3.5, coolY - 1.8);
    ctx.lineTo(fx, coolY);
    ctx.lineTo(fx - 3.5, coolY + 1.8);
    ctx.stroke();
  }
  ctx.restore();

  // --- Underground Layer 3: Redundant 480V PDU Power Bus (GROUND_Y + 72) ---
  ctx.save();
  const pduY = GROUND_Y + 72;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(118, pduY - 1.8);
  ctx.lineTo(utilityEndX, pduY - 1.8);
  ctx.stroke();
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(118, pduY + 1.8);
  ctx.lineTo(utilityEndX, pduY + 1.8);
  ctx.stroke();

  for (const gx of [620, 985, 1570, 2193, 2705, utilityEndX]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.fillRect(gx - 4.5, pduY - 3.8, 9, 7.6);
    ctx.strokeRect(gx - 4.5, pduY - 3.8, 9, 7.6);
    ctx.beginPath();
    ctx.moveTo(gx, pduY + 3.8);
    ctx.lineTo(gx, pduY + 7);
    ctx.moveTo(gx - 6, pduY + 7);
    ctx.lineTo(gx + 6, pduY + 7);
    ctx.moveTo(gx - 3.5, pduY + 9.5);
    ctx.lineTo(gx + 3.5, pduY + 9.5);
    ctx.stroke();
  }
  ctx.restore();

  // Left-margin architectural stratum legend tags
  const stratumLabels: Array<[number, string]> = [
    [fiberY, 'FIBRE'],
    [coolY, 'COOL'],
    [pduY, 'PDU 480V'],
  ];
  ctx.save();
  ctx.font = '600 7.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  for (const [ly, text] of stratumLabels) {
    const tw = ctx.measureText(text).width + 8;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = inkAlpha(0.32);
    ctx.lineWidth = 0.8;
    ctx.fillRect(16, ly - 5.5, tw, 11);
    ctx.strokeRect(16, ly - 5.5, tw, 11);
    ctx.fillStyle = INK;
    ctx.fillText(text, 20, ly + 2.5);
  }
  ctx.restore();

  // Excavated trench cutout at Zone C right side (x: 2948..3024)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(2948, GROUND_Y);
  ctx.lineTo(2958, GROUND_Y + 46);
  ctx.lineTo(3014, GROUND_Y + 46);
  ctx.lineTo(3024, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Main continuous ink site-apron ground line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(2948, GROUND_Y);
  ctx.lineTo(2958, GROUND_Y + 46);
  ctx.lineTo(3014, GROUND_Y + 46);
  ctx.lineTo(3024, GROUND_Y);
  ctx.lineTo(WORLD_W, GROUND_Y);
  ctx.stroke();

  // Turnaround safety barrier right before the excavation trench
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.fillRect(2933, GROUND_Y - 14, 12, 14);
  ctx.strokeRect(2933, GROUND_Y - 14, 12, 14);
  ctx.beginPath();
  ctx.moveTo(2933, GROUND_Y - 7);
  ctx.lineTo(2945, GROUND_Y - 7);
  ctx.stroke();

  // Lower road curb line
  ctx.strokeStyle = inkAlpha(0.55);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 34);
  ctx.lineTo(2942, GROUND_Y + 34);
  ctx.moveTo(3020, GROUND_Y + 34);
  ctx.lineTo(WORLD_W, GROUND_Y + 34);
  ctx.stroke();

  ctx.restore();
}

function drawDiagonalHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step = 10,
  alpha = 0.2
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = inkAlpha(alpha);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let sx = x - h; sx < x + w + h; sx += step) {
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + h, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBuildingSite(
  ctx: CanvasRenderingContext2D,
  site: BuildingSiteConfig,
  state: SiteState
): void {
  const localProgress = clamp(state.progress + site.progressOffset, 0, 100);
  const stage = getStageForProgress(localProgress, site.floorHeights.length);
  const { left, right } = site;
  const totalW = right - left;

  ctx.save();

  // Heavy chassis / raised-floor foundation plinth below grade
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillRect(left - 12, GROUND_Y, totalW + 24, 18);
  drawDiagonalHatch(ctx, left - 12, GROUND_Y, totalW + 24, 18, 10, 0.16);
  ctx.strokeRect(left - 12, GROUND_Y, totalW + 24, 18);

  if (site.kind === 'workstation') {
    drawWorkstationSite(ctx, site, stage, state.time);
  } else if (site.kind === 'serverRack') {
    drawServerRackSite(ctx, site, stage, state);
  } else {
    drawAiCoreSite(ctx, site, stage, state.time);
  }

  ctx.restore();
}

/**
 * Zone A · Monumental desktop computer workstation + ATX tower under construction.
 */
function drawWorkstationSite(
  ctx: CanvasRenderingContext2D,
  site: BuildingSiteConfig,
  stage: ReturnType<typeof getStageForProgress>,
  time: number
): void {
  const { left, right } = site;
  const monitorLeft = left + 12;
  const monitorW = 266;
  const standTop = GROUND_Y - 26;
  const totalScreenH = 158;
  const buildFactor = clamp(stage.steelFrame * 1.1, 0.35, 1);
  const monTop = standTop - totalScreenH * buildFactor;
  const monH = standTop - monTop;

  // Low desktop service plinth + mechanical keyboard silhouette at ground level
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillRect(left + 4, GROUND_Y - 12, monitorW + 20, 12);
  ctx.strokeRect(left + 4, GROUND_Y - 12, monitorW + 20, 12);

  // Mechanical keyboard profile centered in front of monitor
  const kbX = monitorLeft + 52;
  const kbW = 148;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(kbX, GROUND_Y - 21, kbW, 9);
  ctx.strokeRect(kbX, GROUND_Y - 21, kbW, 9);
  ctx.lineWidth = 1;
  for (let kx = kbX + 6; kx < kbX + kbW - 6; kx += 10) {
    ctx.beginPath();
    ctx.moveTo(kx, GROUND_Y - 21);
    ctx.lineTo(kx, GROUND_Y - 16);
    ctx.stroke();
  }
  // Tiny mouse silhouette next to keyboard
  ctx.beginPath();
  ctx.roundRect(kbX + kbW + 14, GROUND_Y - 19, 14, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Monitor neck pedestal
  const standX = monitorLeft + monitorW / 2;
  ctx.fillStyle = INK;
  ctx.fillRect(standX - 18, standTop, 36, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(standX - 28, GROUND_Y - 14, 56, 4);
  ctx.strokeRect(standX - 28, GROUND_Y - 14, 56, 4);

  // Structural monitor frame (outer bezel)
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(monitorLeft, monTop, monitorW, monH);
  ctx.strokeRect(monitorLeft, monTop, monitorW, monH);

  // Subtle cross-bracing behind unfinished screen area
  if (stage.masonry < 0.72) {
    ctx.strokeStyle = inkAlpha(0.24);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(monitorLeft + 8, monTop + 8);
    ctx.lineTo(monitorLeft + monitorW - 8, standTop - 8);
    ctx.moveTo(monitorLeft + monitorW - 8, monTop + 8);
    ctx.lineTo(monitorLeft + 8, standTop - 8);
    ctx.stroke();
  }

  // Inner display screen bezel
  const pad = 10;
  const sx = monitorLeft + pad;
  const sy = monTop + pad;
  const sw = monitorW - pad * 2;
  const sh = Math.max(12, monH - pad * 2 - 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeRect(sx, sy, sw, sh);

  // Lower monitor chin branding line & power LED square
  ctx.fillStyle = INK;
  ctx.fillRect(standX - 12, standTop - 7, 24, 2);
  ctx.fillRect(monitorLeft + monitorW - 18, standTop - 7, 4, 4);

  // Progressive IDE / code window panes inside monitor display
  const contentFill = clamp((stage.masonry - 0.1) * 1.4, 0, 1);
  if (contentFill > 0.08 && sh > 28) {
    // Window chrome title bar
    ctx.fillStyle = inkAlpha(0.08);
    ctx.fillRect(sx + 1, sy + 1, sw - 2, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 15);
    ctx.lineTo(sx + sw, sy + 15);
    ctx.stroke();

    // Window control circles (monochrome wireframe)
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx + 9 + i * 9, sy + 8, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sidebar file-tree divider
    const sideW = 54;
    ctx.strokeStyle = inkAlpha(0.5);
    ctx.beginPath();
    ctx.moveTo(sx + sideW, sy + 15);
    ctx.lineTo(sx + sideW, sy + sh);
    ctx.stroke();

    // Sidebar items
    const rows = Math.floor(((sh - 24) / 10) * contentFill);
    ctx.fillStyle = inkAlpha(0.28);
    for (let r = 0; r < Math.min(rows, 8); r++) {
      const w = 18 + ((r * 13) % 24);
      ctx.fillRect(sx + 8, sy + 23 + r * 10, w, 3.2);
    }

    // Code lines inside main editor pane
    const codeX = sx + sideW + 10;
    ctx.fillStyle = INK;
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillText('>_', codeX, sy + 30);

    for (let r = 0; r < rows; r++) {
      const ly = sy + 38 + r * 10;
      if (ly > sy + sh - 10) break;
      const indent = (r % 4 === 1 || r % 4 === 2 ? 12 : 0) + (r % 5 === 3 ? 20 : 0);
      const lineW = Math.min(sw - sideW - 26 - indent, 38 + ((r * 37) % 86));
      ctx.fillStyle = r % 3 === 0 ? INK : inkAlpha(0.45);
      ctx.fillRect(codeX + indent, ly, lineW, 3);
      // Small line gutter number tick
      ctx.fillStyle = inkAlpha(0.22);
      ctx.fillRect(codeX - 6, ly, 3, 3);
    }

    // Blinking terminal cursor
    if (Math.sin(time * 4.6) > 0) {
      ctx.fillStyle = INK;
      ctx.fillRect(codeX + 16, sy + 22, 6, 9);
    }
  }

  // Service catwalk platform & light guardrail aligned to worker floor
  const catwalkY = getSiteFloorTopY(site, 1);
  ctx.strokeStyle = inkAlpha(0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, catwalkY - 13);
  ctx.lineTo(left + monitorW + 20, catwalkY - 13);
  for (let px = left + 16; px <= left + monitorW + 16; px += 52) {
    ctx.moveTo(px, catwalkY - 13);
    ctx.lineTo(px, catwalkY - 2);
  }
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(left - 2, catwalkY - 2, monitorW + 24, 5);
  ctx.strokeRect(left - 2, catwalkY - 2, monitorW + 24, 5);

  // Towering desktop ATX workstation chassis on the right side
  const towerX = left + 302;
  const towerW = right - towerX;
  const towerH = Math.max(72, 194 * clamp(stage.steelFrame * 1.15, 0.4, 1));
  const towerTop = GROUND_Y - towerH;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(towerX, towerTop, towerW, towerH);
  ctx.strokeRect(towerX, towerTop, towerW, towerH);

  // Front inner panel seam
  ctx.lineWidth = 1.2;
  ctx.strokeRect(towerX + 8, towerTop + 8, towerW - 16, towerH - 16);

  // Top IO bar (power button + USB ports)
  if (towerH > 95) {
    ctx.beginPath();
    ctx.arc(towerX + 22, towerTop + 20, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = Math.sin(time * 2) > 0 ? INK : '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.fillRect(towerX + 36, towerTop + 17, 14, 5);
    ctx.fillRect(towerX + 56, towerTop + 17, 14, 5);
    ctx.fillRect(towerX + 76, towerTop + 17, 14, 5);

    // Optical / SSD drive bays
    for (let i = 0; i < 3; i++) {
      const by = towerTop + 36 + i * 16;
      if (by + 12 > GROUND_Y - 76) break;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.fillRect(towerX + 14, by, towerW - 28, 11);
      ctx.strokeRect(towerX + 14, by, towerW - 28, 11);
      ctx.fillStyle = INK;
      ctx.fillRect(towerX + towerW - 26, by + 4, 6, 3);
    }

    // Lower spinning cooling intake fan inside ATX chassis
    const fanCx = towerX + towerW / 2;
    const fanCy = GROUND_Y - 46;
    const fanR = 26;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(fanCx, fanCy, fanR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning blades
    ctx.save();
    ctx.translate(fanCx, fanCy);
    ctx.rotate(time * 2.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (let b = 0; b < 6; b++) {
      const a = (b * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(a + 0.35) * (fanR * 0.6),
        Math.sin(a + 0.35) * (fanR * 0.6),
        Math.cos(a) * (fanR - 4),
        Math.sin(a) * (fanR - 4)
      );
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Zone B · Monumental 5-bay 19" server rack cluster under construction.
 */
function drawServerRackSite(
  ctx: CanvasRenderingContext2D,
  site: BuildingSiteConfig,
  stage: ReturnType<typeof getStageForProgress>,
  state: SiteState
): void {
  const { left, right, bays } = site;
  const totalW = right - left;
  const bayWidth = totalW / bays;

  // Populated blade servers per tier/bay
  for (let f = 0; f < stage.floorsVisible; f++) {
    const floorBottom = getSiteFloorTopY(site, f);
    const floorTop = getSiteFloorTopY(site, f + 1);
    const floorH = floorBottom - floorTop;

    for (let b = 0; b < bays; b++) {
      const bx = left + b * bayWidth;
      const threshold = f * 0.19 + b * 0.04;
      const bayFill = Math.max(0, Math.min(1, (stage.masonry - threshold) * 3.2));
      if (bayFill <= 0.03) continue;

      const innerX = bx + 6;
      const innerW = bayWidth - 12;
      const bladeCount = f === 0 ? 4 : 3;
      const bladeH = Math.floor((floorH - 14) / bladeCount) - 3;
      const visibleBlades = Math.max(1, Math.round(bladeCount * bayFill));

      for (let u = 0; u < visibleBlades; u++) {
        const uy = floorBottom - 6 - (u + 1) * (bladeH + 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.fillRect(innerX, uy, innerW, bladeH);
        ctx.strokeRect(innerX, uy, innerW, bladeH);

        // Drive-bay vertical slot lines
        ctx.strokeStyle = inkAlpha(0.45);
        ctx.lineWidth = 0.85;
        for (let sx = innerX + 12; sx < innerX + innerW - 18; sx += 11) {
          ctx.beginPath();
          ctx.moveTo(sx, uy + 2.5);
          ctx.lineTo(sx, uy + bladeH - 2.5);
          ctx.stroke();
        }

        // Rack grab ears
        ctx.fillStyle = INK;
        ctx.fillRect(innerX + 2, uy + 3, 2.5, bladeH - 6);
        ctx.fillRect(innerX + innerW - 4.5, uy + 3, 2.5, bladeH - 6);

        // Monochrome blinking status LED squares
        const ledOn1 = Math.sin(state.time * 3.8 + b * 1.7 + f * 2.3 + u * 1.1) > -0.1;
        const ledOn2 = Math.cos(state.time * 5.2 + b * 2.9 + u * 1.9) > 0.35;
        ctx.fillStyle = ledOn1 ? INK : '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        ctx.fillRect(innerX + innerW - 14, uy + bladeH / 2 - 2, 3.5, 3.5);
        ctx.strokeRect(innerX + innerW - 14, uy + bladeH / 2 - 2, 3.5, 3.5);
        ctx.fillStyle = ledOn2 ? INK : '#FFFFFF';
        ctx.fillRect(innerX + innerW - 9, uy + bladeH / 2 - 2, 3.5, 3.5);
        ctx.strokeRect(innerX + innerW - 9, uy + bladeH / 2 - 2, 3.5, 3.5);
      }
    }
  }

  // Vertical 19" rack structural rails, X-bracing & horizontal cable trays
  for (let f = 0; f < stage.floorsVisible; f++) {
    const floorBottom = getSiteFloorTopY(site, f);
    const floorTop = getSiteFloorTopY(site, f + 1);
    const colGrowth = Math.max(0.25, Math.min(1, (stage.steelFrame - f * 0.14) * 2.6));
    const colTop = floorBottom - (floorBottom - floorTop) * colGrowth;

    // Cross-bracing on unpopulated rack bays
    ctx.strokeStyle = inkAlpha(0.38);
    ctx.lineWidth = 1.05;
    for (let b = 0; b < bays; b++) {
      if ((f + b) % 2 === 0 && stage.masonry < f * 0.18 + b * 0.04 + 0.3) {
        const bx = left + b * bayWidth;
        ctx.beginPath();
        ctx.moveTo(bx + 5, floorBottom - 2);
        ctx.lineTo(bx + bayWidth - 5, colTop + 5);
        ctx.moveTo(bx + bayWidth - 5, floorBottom - 2);
        ctx.lineTo(bx + 5, colTop + 5);
        ctx.stroke();
      }
    }

    // Solid black ink vertical 19" rack uprights with punched mounting holes
    for (let b = 0; b <= bays; b++) {
      const cx = left + b * bayWidth;
      ctx.fillStyle = INK;
      ctx.fillRect(cx - 4.5, colTop, 9, floorBottom - colTop);
      ctx.fillStyle = '#FFFFFF';
      for (let py = colTop + 5; py < floorBottom - 4; py += 8) {
        ctx.fillRect(cx - 1, py, 2, 2);
      }

      if (f === stage.floorsVisible - 1 && stage.roofTruss < 0.45) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 2.5, colTop);
        ctx.lineTo(cx - 2.5, colTop - 16);
        ctx.moveTo(cx + 2.5, colTop);
        ctx.lineTo(cx + 2.5, colTop - 13);
        ctx.stroke();
      }
    }

    // Horizontal bus/rack shelf divider
    const slabReady = Math.max(0, Math.min(1, (stage.slabs - f * 0.14) * 2.8));
    if (slabReady > 0.1) {
      const beamW = totalW * slabReady;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillRect(left - 5, floorTop - 4.5, beamW + 10, site.slabThickness);
      drawDiagonalHatch(ctx, left - 5, floorTop - 4.5, beamW + 10, site.slabThickness, 10, 0.24);
      ctx.strokeRect(left - 5, floorTop - 4.5, beamW + 10, site.slabThickness);
    }
  }

  // Vertical fiber-optic patch trunk down bay 2 when integrated
  if (stage.windowsAndNet > 0.15 && stage.floorsVisible >= 3) {
    const trunkX = left + bayWidth * 2 + 12;
    const trunkW = bayWidth - 24;
    const trunkTop = getSiteFloorTopY(site, 3) + 6;
    const trunkBottom = getSiteFloorTopY(site, 1) - 6;
    const trunkH = (trunkBottom - trunkTop) * Math.min(1, stage.windowsAndNet * 1.3);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.fillRect(trunkX, trunkTop, trunkW, trunkH);
    ctx.strokeRect(trunkX, trunkTop, trunkW, trunkH);

    // Parallel vertical fiber strands
    ctx.strokeStyle = inkAlpha(0.7);
    for (let x = trunkX + 10; x < trunkX + trunkW - 6; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, trunkTop + 2);
      ctx.lineTo(x, trunkTop + trunkH - 2);
      ctx.stroke();
    }
    // Horizontal cable tie combs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    for (let y = trunkTop + 14; y < trunkTop + trunkH - 6; y += 20) {
      ctx.beginPath();
      ctx.moveTo(trunkX, y);
      ctx.lineTo(trunkX + trunkW, y);
      ctx.stroke();
    }
  }

  // Rooftop CRAC cooling manifold & heat-sink fin array
  if (stage.roofTruss > 0.12) {
    const roofY = getSiteFloorTopY(site, stage.floorsVisible) - 4.5;
    const unitW = 68;
    const unitH = 18 * Math.min(1, stage.roofTruss * 1.3);
    for (const frac of [0.22, 0.78]) {
      const ux = left + totalW * frac - unitW / 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(ux, roofY - unitH, unitW, unitH);
      ctx.strokeRect(ux, roofY - unitH, unitW, unitH);
      ctx.strokeStyle = inkAlpha(0.5);
      ctx.lineWidth = 1;
      for (let fx = ux + 8; fx < ux + unitW - 4; fx += 8) {
        ctx.beginPath();
        ctx.moveTo(fx, roofY - unitH + 2);
        ctx.lineTo(fx, roofY - 2);
        ctx.stroke();
      }
    }
  }

  // Starburst soldering/welding arc for the Systems Engineer in Zone B
  const welder = state.workers.find((w) => w.role === 'welder');
  if (welder && state.progress >= welder.minProgress && Math.sin(state.time * 45) > 0.2) {
    const wx = welder.x + welder.facing * 16;
    const wy = welder.y - 18;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + state.time * 4;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * 3, wy + Math.sin(a) * 3);
      ctx.lineTo(
        wx + Math.cos(a) * (i % 2 === 0 ? 13 : 8),
        wy + Math.sin(a) * (i % 2 === 0 ? 13 : 8)
      );
      ctx.stroke();
    }
  }
}

/**
 * Zone C · Wide AI Tensor / Neural Compute Hall with heatsink sawtooth roof & live animated neural graph.
 */
function drawAiCoreSite(
  ctx: CanvasRenderingContext2D,
  site: BuildingSiteConfig,
  stage: ReturnType<typeof getStageForProgress>,
  time: number
): void {
  const { left, right, bays } = site;
  const totalW = right - left;
  const bayW = totalW / bays;
  const colH = 102;
  const roofY = GROUND_Y - colH;

  // Clean white architectural core enclosure
  if (stage.masonry > 0.08) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(left, roofY, totalW, colH);
  }

  // Left bay: stacked Tensor GPU heatsink rack
  const gpuX = left + 10;
  const gpuW = bayW - 20;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(gpuX, GROUND_Y - 88, gpuW, 88);
  ctx.strokeRect(gpuX, GROUND_Y - 88, gpuW, 88);
  for (let fy = GROUND_Y - 80; fy < GROUND_Y - 6; fy += 8) {
    ctx.strokeStyle = inkAlpha(0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gpuX + 5, fy);
    ctx.lineTo(gpuX + gpuW - 5, fy);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 4 + fy * 0.4) > 0 ? INK : '#FFFFFF';
    ctx.fillRect(gpuX + gpuW - 11, fy - 2.5, 3, 3);
  }

  // Center + right open bay: live animated layered neural network graph (3 -> 5 -> 5 -> 2)
  const nnLeft = left + bayW + 28;
  const nnRight = right - 28;
  const nnMidY = roofY + colH * 0.52;
  const layers = [3, 5, 5, 2];
  const nodePositions: Array<Array<{ x: number; y: number }>> = [];

  for (let l = 0; l < layers.length; l++) {
    const lx = nnLeft + ((nnRight - nnLeft) * l) / (layers.length - 1);
    const count = layers[l];
    const spacing = 16;
    const startY = nnMidY - ((count - 1) * spacing) / 2;
    const nodes: Array<{ x: number; y: number }> = [];
    for (let n = 0; n < count; n++) {
      nodes.push({ x: lx, y: startY + n * spacing });
    }
    nodePositions.push(nodes);
  }

  // Synaptic connections (faint crisp lines)
  const nnReveal = clamp(stage.masonry * 1.2, 0.25, 1);
  ctx.strokeStyle = inkAlpha(0.28 * nnReveal);
  ctx.lineWidth = 0.85;
  for (let l = 0; l < nodePositions.length - 1; l++) {
    const curr = nodePositions[l];
    const next = nodePositions[l + 1];
    for (const a of curr) {
      for (const b of next) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  // Animated monochrome signal pulses gliding left -> right along selected edges
  ctx.fillStyle = INK;
  for (let l = 0; l < nodePositions.length - 1; l++) {
    const curr = nodePositions[l];
    const next = nodePositions[l + 1];
    for (let p = 0; p < 3; p++) {
      const a = curr[(p + l) % curr.length];
      const b = next[(p * 2 + l) % next.length];
      const t = (time * 0.85 + l * 0.31 + p * 0.37) % 1;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Neuron circles
  for (let l = 0; l < nodePositions.length; l++) {
    for (let n = 0; n < nodePositions[l].length; n++) {
      const pt = nodePositions[l][n];
      const active = Math.sin(time * 3.4 - l * 1.2 + n * 0.9) > 0.35;
      ctx.fillStyle = active ? INK : '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Portal structural columns
  for (let b = 0; b <= bays; b++) {
    if (b >= 2 && b <= 3) continue; // Keep center neural bay open & unobstructed
    const cx = left + b * bayW;
    ctx.fillStyle = INK;
    ctx.fillRect(cx - 4, roofY, 8, colH);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, roofY + 2);
    ctx.lineTo(cx, GROUND_Y - 2);
    ctx.stroke();
  }

  // Top frame beam of AI bay
  ctx.fillStyle = INK;
  ctx.fillRect(left - 2, roofY - 2, totalW + 4, 4);

  // Rhythmic heatsink sawtooth cooling-fin roof trusses
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  const activeBays = Math.max(1, Math.ceil(stage.steelFrame * bays));
  for (let b = 0; b < activeBays; b++) {
    const bx = left + b * bayW;
    ctx.beginPath();
    ctx.moveTo(bx, roofY);
    ctx.lineTo(bx + bayW * 0.25, roofY - 38);
    ctx.lineTo(bx + bayW, roofY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = inkAlpha(0.45);
    ctx.lineWidth = 0.9;
    for (let fx = bx + 12; fx < bx + bayW - 6; fx += 10) {
      const peakX = bx + bayW * 0.25;
      const topY =
        fx <= peakX
          ? roofY - ((fx - bx) / (bayW * 0.25)) * 38
          : roofY - ((bx + bayW - fx) / (bayW * 0.75)) * 38;
      ctx.beginPath();
      ctx.moveTo(fx, roofY);
      ctx.lineTo(fx, topY + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
  }

  // Crisp subtle engraved label on the GPU rack lintel
  ctx.fillStyle = INK;
  ctx.font = '600 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TENSOR · AI', gpuX + gpuW / 2, GROUND_Y - 92);
}

/**
 * Inter-site tech monuments: Git branch totem, PostgreSQL/SQL Database cylinder stack,
 * CPU/SoC microchip die display, and fiber-optic cable spool.
 */
function drawTechMonuments(
  ctx: CanvasRenderingContext2D,
  state: SiteState,
  options: RenderOptions
): void {
  drawGitTotem(ctx, 32, GROUND_Y, state.time, options.selected?.id === 'git' || options.hoveredId === 'git');
  drawDatabaseStack(
    ctx,
    985,
    GROUND_Y,
    state.time,
    options.selected?.id === 'db' || options.hoveredId === 'db'
  );
  drawMicrochipMonument(
    ctx,
    2193,
    GROUND_Y,
    state.time,
    options.selected?.id === 'cpu' || options.hoveredId === 'cpu'
  );
  drawFiberSpool(
    ctx,
    2292,
    GROUND_Y,
    state.time,
    options.selected?.id === 'reel' || options.hoveredId === 'reel'
  );
}

function drawGitTotem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  time: number,
  highlighted: boolean
): void {
  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - 20, groundY - 78, 40, 80);
    ctx.setLineDash([]);
  }
  // Vertical commit spine & feature branch merging back into main
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(cx - 16, groundY - 70, 32, 70);
  ctx.strokeRect(cx - 16, groundY - 70, 32, 70);

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 5, groundY - 12);
  ctx.lineTo(cx - 5, groundY - 58);
  ctx.moveTo(cx - 5, groundY - 22);
  ctx.bezierCurveTo(cx + 8, groundY - 22, cx + 8, groundY - 36, cx + 7, groundY - 40);
  ctx.bezierCurveTo(cx + 7, groundY - 46, cx - 5, groundY - 48, cx - 5, groundY - 50);
  ctx.stroke();

  const commits = [
    [cx - 5, groundY - 14],
    [cx - 5, groundY - 34],
    [cx + 7, groundY - 38],
    [cx - 5, groundY - 56],
  ];
  commits.forEach(([x, y], i) => {
    const active = Math.floor(time * 1.8) % commits.length === i;
    ctx.fillStyle = active ? INK : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = INK;
  ctx.font = '600 7px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GIT', cx, groundY - 62);
  ctx.restore();
}

function drawDatabaseStack(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  time: number,
  highlighted: boolean
): void {
  const rx = 36;
  const ry = 9;
  const discH = 22;

  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - rx - 10, groundY - 96, (rx + 10) * 2, 98);
    ctx.setLineDash([]);
  }

  // Plinth base
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - rx - 6, groundY - 10, (rx + 6) * 2, 10);
  ctx.strokeRect(cx - rx - 6, groundY - 10, (rx + 6) * 2, 10);

  // 3 stacked cylindrical DB platters
  for (let i = 0; i < 3; i++) {
    const botY = groundY - 14 - i * (discH + 4);
    const topY = botY - discH + 4;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx - rx, botY);
    ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top ellipse cap
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // I/O activity LED ticks
    for (let l = 0; l < 3; l++) {
      const on = Math.sin(time * 4.2 + i * 1.9 + l * 1.1) > 0;
      ctx.fillStyle = on ? INK : '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.fillRect(cx - 22 + l * 8, topY + 12, 4, 4);
      ctx.strokeRect(cx - 22 + l * 8, topY + 12, 4, 4);
    }

    // Horizontal slot line
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 6, topY + 14);
    ctx.lineTo(cx + 24, topY + 14);
    ctx.stroke();
  }

  ctx.fillStyle = INK;
  ctx.font = '600 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SQL · DB', cx, groundY - 82);
  ctx.restore();
}

function drawMicrochipMonument(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  time: number,
  highlighted: boolean
): void {
  const size = 56;
  const cy = groundY - 48;
  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - 48, groundY - 98, 96, 100);
    ctx.setLineDash([]);
  }

  // Stand legs holding the CPU monument vertically
  ctx.fillStyle = INK;
  ctx.fillRect(cx - 18, groundY - 22, 6, 22);
  ctx.fillRect(cx + 12, groundY - 22, 6, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(cx - 32, groundY - 8, 64, 8);
  ctx.strokeRect(cx - 32, groundY - 8, 64, 8);

  // Symmetric contact pins on all 4 sides
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let p = -20; p <= 20; p += 8) {
    ctx.moveTo(cx + p, cy - size / 2);
    ctx.lineTo(cx + p, cy - size / 2 - 8);
    ctx.moveTo(cx + p, cy + size / 2);
    ctx.lineTo(cx + p, cy + size / 2 + 8);
    ctx.moveTo(cx - size / 2, cy + p);
    ctx.lineTo(cx - size / 2 - 8, cy + p);
    ctx.moveTo(cx + size / 2, cy + p);
    ctx.lineTo(cx + size / 2 + 8, cy + p);
  }
  ctx.stroke();

  // Outer IC package
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.8;
  ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
  ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);

  // Corner pin-1 notch
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx - size / 2 + 6, cy - size / 2 + 6, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Inner silicon die
  const die = 32;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.fillRect(cx - die / 2, cy - die / 2, die, die);
  ctx.strokeRect(cx - die / 2, cy - die / 2, die, die);

  // Internal logic grid pulsing lightly
  const pulse = Math.floor(time * 2.5) % 4;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const idx = r * 2 + c;
      ctx.fillStyle = idx === pulse ? INK : inkAlpha(0.14);
      ctx.fillRect(cx - 11 + c * 12, cy - 11 + r * 12, 9, 9);
    }
  }

  ctx.fillStyle = INK;
  ctx.font = '600 7.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CPU', cx, cy + 24);
  ctx.restore();
}

function drawFiberSpool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  time: number,
  highlighted: boolean
): void {
  const r = 22;
  const cy = groundY - r;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 8, groundY - 2);
  ctx.lineTo(2510, groundY - 2);
  ctx.stroke();

  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - 28, groundY - 50, 56, 52);
    ctx.setLineDash([]);
  }

  // Drum wheel
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner coiled fiber rings
  ctx.lineWidth = 1;
  ctx.strokeStyle = inkAlpha(0.45);
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating drum spokes
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
    ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawSiteScaffolding(
  ctx: CanvasRenderingContext2D,
  site: BuildingSiteConfig,
  globalProgress: number
): void {
  const stage = getStageForProgress(clamp(globalProgress + site.progressOffset, 0, 100), site.floorHeights.length);
  if (stage.scaffolding < 0.1) return;
  const levels = Math.min(stage.floorsVisible, Math.max(1, Math.ceil(stage.scaffolding * 3)));

  drawScaffoldTower(ctx, site.left - 22, site.left - 2, site, levels);
  drawScaffoldTower(ctx, site.right + 2, site.right + 22, site, levels);
}

function drawScaffoldTower(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  site: BuildingSiteConfig,
  levels: number
): void {
  const topY = getSiteFloorTopY(site, levels);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x1, GROUND_Y);
  ctx.lineTo(x1, topY - 12);
  ctx.moveTo(x2, GROUND_Y);
  ctx.lineTo(x2, topY - 12);
  ctx.stroke();

  for (let l = 1; l <= levels; l++) {
    const y = getSiteFloorTopY(site, l);
    const prevY = getSiteFloorTopY(site, l - 1);
    ctx.strokeStyle = inkAlpha(0.55);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x1, prevY);
    ctx.lineTo(x2, y);
    ctx.moveTo(x2, prevY);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.fillRect(x1 - 2, y - 2.5, x2 - x1 + 4, 5);
    ctx.strokeRect(x1 - 2, y - 2.5, x2 - x1 + 4, 5);
  }
  ctx.restore();
}

function drawCrane(ctx: CanvasRenderingContext2D, crane: CraneState, highlighted: boolean): void {
  const { mastX, jibY, jibDir, maxReach, counterJibLength } = crane;
  const halfW = 10;
  const jibH = 18;

  ctx.save();

  if (highlighted) {
    ctx.save();
    ctx.strokeStyle = inkAlpha(0.32);
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    const minX = jibDir === 1 ? mastX - counterJibLength - 10 : mastX - maxReach - 10;
    const maxX = jibDir === 1 ? mastX + maxReach + 10 : mastX + counterJibLength + 10;
    ctx.strokeRect(minX, jibY - 14, maxX - minX, jibH + 38);
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Ballast base
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillRect(mastX - 30, GROUND_Y - 14, 60, 14);
  drawDiagonalHatch(ctx, mastX - 30, GROUND_Y - 14, 60, 14, 8, 0.22);
  ctx.strokeRect(mastX - 30, GROUND_Y - 14, 60, 14);

  // Lattice mast bays
  const bayH = 24;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  for (let y = GROUND_Y - 14; y > jibY + jibH; y -= bayH) {
    const segTop = Math.max(jibY + jibH, y - bayH);
    ctx.beginPath();
    ctx.moveTo(mastX - halfW, y);
    ctx.lineTo(mastX + halfW, segTop);
    ctx.moveTo(mastX + halfW, y);
    ctx.lineTo(mastX - halfW, segTop);
    ctx.moveTo(mastX - halfW, segTop);
    ctx.lineTo(mastX + halfW, segTop);
    ctx.stroke();
  }

  // Vertical chords
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(mastX - halfW - 2.5, jibY + jibH, 4, GROUND_Y - 14 - (jibY + jibH));
  ctx.strokeRect(mastX - halfW - 2.5, jibY + jibH, 4, GROUND_Y - 14 - (jibY + jibH));
  ctx.fillRect(mastX + halfW - 1.5, jibY + jibH, 4, GROUND_Y - 14 - (jibY + jibH));
  ctx.strokeRect(mastX + halfW - 1.5, jibY + jibH, 4, GROUND_Y - 14 - (jibY + jibH));

  // Horizontal jib lattice
  const jibStart = mastX - jibDir * counterJibLength;
  const jibEnd = mastX + jibDir * maxReach;
  const leftJib = Math.min(jibStart, jibEnd);
  const rightJib = Math.max(jibStart, jibEnd);

  let up = true;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.15;
  for (let x = leftJib; x < rightJib; x += 20) {
    const nx = Math.min(rightJib, x + 20);
    ctx.beginPath();
    if (up) {
      ctx.moveTo(x, jibY + jibH);
      ctx.lineTo(nx, jibY + 2);
    } else {
      ctx.moveTo(x, jibY + 2);
      ctx.lineTo(nx, jibY + jibH);
    }
    ctx.stroke();
    up = !up;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(leftJib, jibY, rightJib - leftJib, 4);
  ctx.strokeRect(leftJib, jibY, rightJib - leftJib, 4);
  ctx.fillRect(leftJib, jibY + jibH - 2, rightJib - leftJib, 4);
  ctx.strokeRect(leftJib, jibY + jibH - 2, rightJib - leftJib, 4);

  // Counterweights
  const cwX = jibDir === 1 ? leftJib + 4 : rightJib - 44;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cwX + i * 13, jibY - 10, 11, 28);
    drawDiagonalHatch(ctx, cwX + i * 13, jibY - 10, 11, 28, 5, i % 2 === 0 ? 0.22 : 0.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cwX + i * 13, jibY - 10, 11, 28);
  }

  // Peak & stay cables
  const apexH = crane.peakStyle === 'pointed' ? 42 : 20;
  const apexY = jibY - apexH;
  ctx.fillStyle = crane.peakStyle === 'pointed' ? '#FFFFFF' : INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(mastX - 12, jibY);
  ctx.lineTo(mastX, apexY);
  ctx.lineTo(mastX + 12, jibY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mastX, apexY + 2);
  ctx.lineTo(jibStart + jibDir * 10, jibY);
  ctx.moveTo(mastX, apexY + 2);
  ctx.lineTo(mastX + jibDir * (maxReach * 0.56), jibY);
  if (crane.peakStyle === 'pointed') {
    ctx.moveTo(mastX, apexY + 2);
    ctx.lineTo(mastX + jibDir * (maxReach * 0.88), jibY);
  }
  ctx.stroke();

  // Blinking monochrome beacon
  const blink = Math.sin(crane.beaconPhase) > 0.2;
  ctx.fillStyle = blink ? INK : '#FFFFFF';
  ctx.beginPath();
  ctx.arc(mastX, apexY - 3.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (blink) {
    ctx.strokeStyle = inkAlpha(0.42);
    ctx.beginPath();
    ctx.arc(mastX, apexY - 3.5, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Operator cab
  const cabX = jibDir === 1 ? mastX + 10 : mastX - 34;
  const cabY = jibY + jibH + 2;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(cabX, cabY, 24, 24);
  ctx.strokeRect(cabX, cabY, 24, 24);
  const winX = jibDir === 1 ? cabX + 6 : cabX + 3;
  ctx.strokeRect(winX, cabY + 4, 15, 13);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(winX + 7.5, cabY + 11, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Trolley, cables, hook & load
  const { trolleyX, hookX, hookY } = getCraneHookPosition(crane);
  ctx.fillStyle = INK;
  ctx.fillRect(trolleyX - 10, jibY + jibH - 2, 20, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(trolleyX - 3, jibY + jibH + 4);
  ctx.lineTo(hookX - 2.5, hookY - 6);
  ctx.moveTo(trolleyX + 3, jibY + jibH + 4);
  ctx.lineTo(hookX + 2.5, hookY - 6);
  ctx.stroke();

  ctx.save();
  ctx.translate(hookX, hookY);
  ctx.rotate(crane.swayAngle * 0.65);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.fillRect(-6, -7, 12, 10);
  drawDiagonalHatch(ctx, -6, -7, 12, 10, 4, 0.75);
  ctx.strokeRect(-6, -7, 12, 10);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(0, 9);
  ctx.arc(-2, 12, 3.6, -Math.PI / 2, Math.PI * 0.9, false);
  ctx.stroke();

  if (crane.load) {
    drawCraneLoad(ctx, crane.load);
  }
  ctx.restore();

  ctx.restore();
}

function drawCraneLoad(ctx: CanvasRenderingContext2D, load: CraneLoadType): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  if (load === 'beam') {
    // Wide PCIe / CPU bus bar with contact pin notches
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-26, 28);
    ctx.moveTo(0, 14);
    ctx.lineTo(26, 28);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-38, 27, 76, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-34, 30, 68, 4);
    for (let px = -30; px <= 30; px += 8) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px, 37, 4, 3);
    }
  } else if (load === 'bricks') {
    // 2U Rack Blade Server module with drive bays & LEDs
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-20, 26);
    ctx.moveTo(0, 14);
    ctx.lineTo(20, 26);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillRect(-24, 26, 48, 16);
    ctx.strokeRect(-24, 26, 48, 16);
    for (let sx = -16; sx <= 10; sx += 8) {
      ctx.beginPath();
      ctx.moveTo(sx, 28);
      ctx.lineTo(sx, 40);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.fillRect(15, 32, 3.5, 3.5);
    ctx.fillRect(20, 32, 2, 3.5);
  } else if (load === 'concrete') {
    // Finned GPU Tensor heatsink module
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-14, 24);
    ctx.moveTo(0, 14);
    ctx.lineTo(14, 24);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillRect(-18, 24, 36, 18);
    ctx.strokeRect(-18, 24, 36, 18);
    ctx.lineWidth = 1;
    for (let fx = -13; fx <= 13; fx += 5.2) {
      ctx.beginPath();
      ctx.moveTo(fx, 26);
      ctx.lineTo(fx, 40);
      ctx.stroke();
    }
  } else if (load === 'truss') {
    // Connected 4-node neural graph module
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-18, 28);
    ctx.moveTo(0, 14);
    ctx.lineTo(18, 28);
    ctx.stroke();

    const pts = [
      { x: -18, y: 31 },
      { x: 0, y: 22 },
      { x: 18, y: 31 },
      { x: 0, y: 40 },
    ];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
    for (const pt of pts) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTruck(
  ctx: CanvasRenderingContext2D,
  truck: TruckState,
  roadY: number,
  highlighted: boolean
): void {
  ctx.save();
  ctx.translate(truck.x, roadY);

  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-54, -64, 108, 68);
    ctx.setLineDash([]);
  }

  // Flip horizontally to face travel direction (default art faces RIGHT)
  ctx.scale(truck.dir, 1);

  if (truck.kind === 'mixer') {
    drawTruckMixerBody(ctx, truck.drumAngle, truck.wheelAngle);
  } else if (truck.kind === 'dump') {
    drawTruckDumpBody(ctx, truck.bedAngle, truck.loaded, truck.wheelAngle);
  } else {
    drawTruckFlatbedBody(ctx, truck.loaded, truck.wheelAngle);
  }

  ctx.restore();
}

function drawTruckCabAndWheels(
  ctx: CanvasRenderingContext2D,
  wheelPositions: number[],
  wheelAngle: number
): void {
  // Chassis bar
  ctx.fillStyle = INK;
  ctx.fillRect(-44, -15, 84, 5);

  // Exhaust vertical pipe behind cab
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -15);
  ctx.lineTo(14, -52);
  ctx.lineTo(10, -55);
  ctx.stroke();

  // Cab facing right
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, -15);
  ctx.lineTo(16, -44);
  ctx.lineTo(34, -44);
  ctx.lineTo(42, -30);
  ctx.lineTo(42, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Windshield
  ctx.beginPath();
  ctx.moveTo(21, -40);
  ctx.lineTo(32, -40);
  ctx.lineTo(38, -30);
  ctx.lineTo(21, -30);
  ctx.closePath();
  ctx.stroke();

  // Driver head
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(27, -34, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Bumper & tiny headlight notch
  ctx.fillRect(40, -22, 4, 7);

  // Heavy spinning wheels
  for (const wx of wheelPositions) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(wx, -8.5, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(wx, -8.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(wheelAngle) * 2.8, -8.5 - Math.sin(wheelAngle) * 2.8);
    ctx.lineTo(wx + Math.cos(wheelAngle) * 2.8, -8.5 + Math.sin(wheelAngle) * 2.8);
    ctx.stroke();
  }
}

function drawTruckMixerBody(
  ctx: CanvasRenderingContext2D,
  drumAngle: number,
  wheelAngle: number
): void {
  // Cradle & chute
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-36, -15);
  ctx.lineTo(-36, -36);
  ctx.moveTo(6, -15);
  ctx.lineTo(6, -24);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-40, -34);
  ctx.lineTo(-50, -26);
  ctx.lineTo(-48, -23);
  ctx.lineTo(-38, -31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rotating teardrop drum with explicit re-trace before stroke!
  ctx.save();
  ctx.translate(-14, -33);
  ctx.rotate(-0.2);

  const traceDrum = () => {
    ctx.beginPath();
    ctx.moveTo(-27, -8);
    ctx.lineTo(-17, -15);
    ctx.lineTo(12, -15);
    ctx.lineTo(23, -7);
    ctx.lineTo(23, 7);
    ctx.lineTo(12, 15);
    ctx.lineTo(-17, 15);
    ctx.lineTo(-27, 8);
    ctx.closePath();
  };

  traceDrum();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  ctx.clip();
  const offset = (drumAngle * 12) % 20;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  for (let sx = -44 + offset; sx < 38; sx += 13) {
    ctx.beginPath();
    ctx.moveTo(sx, -20);
    ctx.lineTo(sx - 10, 20);
    ctx.stroke();
  }
  ctx.restore();

  traceDrum();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  drawTruckCabAndWheels(ctx, [-30, -12, 28], wheelAngle);
}

function drawTruckDumpBody(
  ctx: CanvasRenderingContext2D,
  bedAngle: number,
  loaded: boolean,
  wheelAngle: number
): void {
  // Tilting rear tipper bed pivoted at rear axle (-34, -17)
  ctx.save();
  ctx.translate(-34, -17);
  ctx.rotate(-bedAngle);

  const traceBed = () => {
    ctx.beginPath();
    ctx.moveTo(-10, -25);
    ctx.lineTo(42, -25);
    ctx.lineTo(44, 0);
    ctx.lineTo(-8, 0);
    ctx.closePath();
  };

  traceBed();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawDiagonalHatch(ctx, -10, -25, 56, 26, 9, 0.16);
  ctx.restore();

  traceBed();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Bed ribs & overhang lip
  ctx.fillStyle = INK;
  ctx.fillRect(36, -28, 10, 3);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, -25);
  ctx.lineTo(8, 0);
  ctx.moveTo(24, -25);
  ctx.lineTo(24, 0);
  ctx.stroke();

  // Stacked silicon data / packet cubes when loaded
  if (loaded) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    const blocks = [
      [-4, -36, 12, 11],
      [10, -36, 12, 11],
      [24, -36, 11, 11],
      [3, -45, 11, 9],
      [16, -45, 11, 9],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = INK;
      ctx.fillRect(bx + 3, by + 3, 3, 2);
      ctx.fillStyle = '#FFFFFF';
    }
  }
  ctx.restore();

  if (bedAngle > 0.04) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(-14, -17 - Math.sin(bedAngle) * 32);
    ctx.stroke();
  }

  drawTruckCabAndWheels(ctx, [-28, -10, 28], wheelAngle);
}

function drawTruckFlatbedBody(
  ctx: CanvasRenderingContext2D,
  loaded: boolean,
  wheelAngle: number
): void {
  // Flatbed steel deck
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-46, -19, 60, 4);
  ctx.strokeRect(-46, -19, 60, 4);

  // Stacked 1U/2U server blades & GPU bars when loaded
  if (loaded) {
    for (let tier = 0; tier < 2; tier++) {
      const y = -27 - tier * 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.fillRect(-44, y, 56, 7);
      ctx.strokeRect(-44, y, 56, 7);
      // Drive bay notches & tiny LED pip
      ctx.strokeStyle = inkAlpha(0.5);
      ctx.lineWidth = 0.9;
      for (let nx = -36; nx <= -2; nx += 8) {
        ctx.beginPath();
        ctx.moveTo(nx, y + 1.5);
        ctx.lineTo(nx, y + 5.5);
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      ctx.fillRect(5, y + 2.2, 3, 2.6);
    }

    // Strap tie-downs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-30, -35);
    ctx.lineTo(-30, -19);
    ctx.moveTo(0, -35);
    ctx.lineTo(0, -19);
    ctx.stroke();
  }

  drawTruckCabAndWheels(ctx, [-32, -14, 28], wheelAngle);
}

function drawSiteCabin(ctx: CanvasRenderingContext2D, options: RenderOptions): void {
  const x = 64;
  const w = 110;
  const h = 58;
  const y = GROUND_Y - h;

  ctx.save();
  if (options.selected?.id === 'algeco' || options.hoveredId === 'algeco') {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x - 5, y - 8, w + 10, h + 10);
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = INK;
  ctx.fillRect(x - 3, y - 5, w + 6, 7);

  // Door & terminal window
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + 12, GROUND_Y - 40, 22, 40);
  ctx.strokeRect(x + 12, GROUND_Y - 40, 22, 40);
  ctx.fillRect(x + 46, y + 16, 40, 24);
  ctx.strokeRect(x + 46, y + 16, 40, 24);
  ctx.fillStyle = INK;
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('>_', x + 66, y + 32);

  // Rooftop label
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeRect(x + 20, y - 20, 70, 14);
  ctx.fillStyle = INK;
  ctx.font = '600 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NOYAU DEV', x + 55, y - 10);
  ctx.restore();
}

function drawConcreteMixer(
  ctx: CanvasRenderingContext2D,
  state: SiteState,
  options: RenderOptions
): void {
  const { x, y, drumAngle } = state.mixer;
  ctx.save();
  if (options.selected?.id === 'mixer' || options.hoveredId === 'mixer') {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y - 26, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x - 6, y - 26);
  ctx.moveTo(x + 16, y - 4);
  ctx.lineTo(x + 8, y - 26);
  ctx.moveTo(x - 18, y - 4);
  ctx.lineTo(x + 18, y - 4);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - 12, y - 5, 5.5, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 5, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x + 1, y - 30);
  ctx.rotate(-0.4);
  const trace = () => {
    ctx.beginPath();
    ctx.roundRect(-17, -12, 31, 24, 9);
  };
  trace();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const off = (drumAngle * 8) % 20;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -10 + off);
  ctx.lineTo(12, -10 + off);
  ctx.moveTo(-16, -10 + off - 20);
  ctx.lineTo(12, -10 + off - 20);
  ctx.stroke();
  ctx.restore();
  trace();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawForklift(
  ctx: CanvasRenderingContext2D,
  state: SiteState,
  highlighted: boolean
): void {
  const { x, y, facing, forkHeight } = state.forklift;
  ctx.save();
  ctx.translate(x, y);
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-32, -56, 68, 60);
    ctx.setLineDash([]);
  }
  ctx.scale(facing, 1);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.lineTo(-10, -42);
  ctx.lineTo(8, -42);
  ctx.lineTo(11, -22);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-18, -24, 30, 16, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.fillRect(-19, -22, 8, 13);
  ctx.fillRect(12, -50, 3.5, 45);

  const fy = -6 - forkHeight * 28;
  ctx.fillRect(15, fy - 9, 2.5, 10);
  ctx.fillRect(15, fy, 20, 2.5);
  // Stacked SSD / 1U server blade pallet carried on forks
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) {
    const by = fy - 4.5 - i * 4.5;
    ctx.fillRect(18, by, 17, 4);
    ctx.strokeRect(18, by, 17, 4);
    ctx.fillStyle = INK;
    ctx.fillRect(31, by + 1, 2, 2);
    ctx.fillStyle = '#FFFFFF';
  }

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(8, -6, 6, 0, Math.PI * 2);
  ctx.arc(-12, -5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(8, -6, 2.2, 0, Math.PI * 2);
  ctx.arc(-12, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoller(
  ctx: CanvasRenderingContext2D,
  state: SiteState,
  highlighted: boolean
): void {
  const { x, y, wheelAngle } = state.roller;
  ctx.save();
  ctx.translate(x, y);
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-30, -50, 60, 54);
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-12, -11, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-12 - Math.cos(wheelAngle) * 7, -11 - Math.sin(wheelAngle) * 7);
  ctx.lineTo(-12 + Math.cos(wheelAngle) * 7, -11 + Math.sin(wheelAngle) * 7);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(14, -9, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(14, -9, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.rect(-2, -25, 24, 13);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(4, -25);
  ctx.lineTo(5, -42);
  ctx.lineTo(18, -42);
  ctx.lineTo(20, -25);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(3, -44, 17, 2.5);
  ctx.restore();
}

function drawExcavator(
  ctx: CanvasRenderingContext2D,
  state: SiteState,
  highlighted: boolean
): void {
  const { x, y, boomAngle, stickAngle, bucketAngle } = state.excavator;
  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.35);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x - 78, y - 78, 122, 82);
    ctx.setLineDash([]);
  }

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(x - 30, y - 14, 60, 14, 7);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  for (let rx = x - 20; rx <= x + 20; rx += 10) {
    ctx.beginPath();
    ctx.arc(rx, y - 7, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 18, y - 36, 44, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(x + 17, y - 33, 9, 15);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 36);
  ctx.lineTo(x - 8, y - 62);
  ctx.lineTo(x + 11, y - 62);
  ctx.lineTo(x + 14, y - 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + 2, y - 49, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x - 11, y - 30);
  ctx.rotate(boomAngle - Math.PI * 0.52);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-4.5, -54, 9, 56);
  ctx.strokeRect(-4.5, -54, 9, 56);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -52);
  ctx.rotate(-stickAngle - 0.9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-3.5, -40, 7, 42);
  ctx.strokeRect(-3.5, -40, 7, 42);

  ctx.translate(0, -38);
  ctx.rotate(bucketAngle - 0.9);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(-17, -5);
  ctx.lineTo(-18, 11);
  ctx.lineTo(-2, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawWorker(
  ctx: CanvasRenderingContext2D,
  w: WorkerState,
  time: number,
  highlighted: boolean
): void {
  ctx.save();
  ctx.translate(w.x, w.y);
  if (highlighted) {
    ctx.strokeStyle = inkAlpha(0.42);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, -18, 15, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.scale(w.facing, 1);

  const walk = w.role === 'bricklayer' && w.speed > 0 ? Math.sin(w.phase) * 5 : 0;

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1.5, -14);
  ctx.lineTo(-1.5 + walk, -2);
  ctx.moveTo(1.5, -14);
  ctx.lineTo(1.5 - walk, -2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-5.5, -28, 11, 15, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -33.5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = w.helmetColor;
  ctx.beginPath();
  ctx.arc(0, -35.5, 5.6, Math.PI, 0, false);
  ctx.lineTo(7.5, -35.5);
  ctx.lineTo(-6.2, -35.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Role tool
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  if (w.role === 'foreman') {
    const wave = Math.sin(time * 2.5) * 3;
    ctx.beginPath();
    ctx.moveTo(3, -25);
    ctx.lineTo(11, -29 + wave);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 1.1;
    ctx.fillRect(6, -22, 10, 7);
    ctx.strokeRect(6, -22, 10, 7);
  } else if (w.role === 'bricklayer') {
    const tap = Math.sin(time * 5.2) * 3;
    ctx.beginPath();
    ctx.moveTo(3, -24);
    ctx.lineTo(12, -19 + tap);
    ctx.stroke();
  } else if (w.role === 'welder') {
    ctx.beginPath();
    ctx.moveTo(3, -24);
    ctx.lineTo(15, -18);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, state: SiteState): void {
  ctx.save();
  for (const p of state.particles) {
    const ratio = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.globalAlpha = ratio * 0.9;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = ratio * 0.45;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawArchitecturalLabels(ctx: CanvasRenderingContext2D, state: SiteState): void {
  ctx.save();
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  // Zone header callouts aligned on one clean top datum
  drawCallout(ctx, 620, 26, 'ZONE A · POSTE LOGICIEL', 22);
  drawCallout(ctx, 1570, 26, 'ZONE B · CLUSTER SERVEURS', 22);
  drawCallout(ctx, 2705, 26, 'ZONE C · MOTEUR IA', 22);

  // Crane labels placed clear of stay-rod cables
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  drawCallout(ctx, state.cranes[0].mastX - 64, state.cranes[0].jibY - 34, 'Grue 1', 20);
  drawCallout(ctx, state.cranes[1].mastX - 64, state.cranes[1].jibY - 34, 'Grue 2', 20);
  drawCallout(ctx, state.cranes[2].mastX + 64, state.cranes[2].jibY - 34, 'Grue 3', 20);
  drawCallout(ctx, state.cranes[3].mastX - 60, state.cranes[3].jibY - 34, 'Grue 4', 20);

  drawCallout(ctx, 985, GROUND_Y - 110, 'Base DB', 20);
  drawCallout(ctx, 2193, GROUND_Y - 110, 'Puce CPU', 20);
  drawCallout(ctx, 3138, GROUND_Y - 178, 'Antenne 5G', 20);
  drawCallout(ctx, state.excavator.x - 10, GROUND_Y - 78, 'Fibre optique', 20);
  drawCallout(ctx, state.roller.x, GROUND_Y - 58, 'Compresseur RAM', 20);
  ctx.restore();
}

function drawCallout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  boxH = 20
): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const w = metrics.width + 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.fillRect(x - w / 2, y - boxH / 2, w, boxH);
  ctx.strokeRect(x - w / 2, y - boxH / 2, w, boxH);
  ctx.fillStyle = INK;
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}
