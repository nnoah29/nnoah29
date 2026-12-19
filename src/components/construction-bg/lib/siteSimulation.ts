import {
  BuildStageInfo,
  BuildingSiteConfig,
  ControlMode,
  CraneLoadType,
  CraneState,
  SelectedEntity,
  SimulationControls,
  SiteState,
  TruckState,
  WorkerState,
} from './siteTypes';

/** Classic panoramic 64:10 architectural ratio (3200 / 500 = 6.4) */
export const WORLD_W = 3200;
export const WORLD_H = 500;
export const GROUND_Y = 410;

export const SITES: BuildingSiteConfig[] = [
  {
    id: 'siteA',
    label: 'Zone A · Poste Logiciel',
    kind: 'workstation',
    left: 410,
    right: 830,
    bays: 4,
    floorHeights: [68, 60, 60],
    slabThickness: 9,
    progressOffset: 10,
  },
  {
    id: 'siteB',
    label: 'Zone B · Cluster Serveurs',
    kind: 'serverRack',
    left: 1320,
    right: 1820,
    bays: 5,
    floorHeights: [68, 62, 62, 62],
    slabThickness: 9,
    progressOffset: 0,
  },
  {
    id: 'siteC',
    label: 'Zone C · Moteur IA',
    kind: 'aiCore',
    left: 2510,
    right: 2900,
    bays: 4,
    floorHeights: [80, 60],
    slabThickness: 9,
    progressOffset: -12,
  },
];

export function getSiteFloorTopY(site: BuildingSiteConfig, floorIndex: number): number {
  let y = GROUND_Y;
  for (let i = 0; i < Math.min(floorIndex, site.floorHeights.length); i++) {
    y -= site.floorHeights[i];
  }
  return y;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function segmentProgress(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp((progress - start) / (end - start), 0, 1);
}

export function getStageForProgress(progress: number, maxFloors = 4): BuildStageInfo {
  const p = clamp(progress, 0, 100);
  const foundations = segmentProgress(p, 0, 18);
  const steelFrame = segmentProgress(p, 8, 52);
  const slabs = segmentProgress(p, 20, 66);
  const scaffolding = segmentProgress(p, 25, 62);
  const masonry = segmentProgress(p, 38, 86);
  const windowsAndNet = segmentProgress(p, 60, 95);
  const roofTruss = segmentProgress(p, 70, 100);

  let floorsVisible = 1;
  if (p >= 28 && maxFloors >= 2) floorsVisible = 2;
  if (p >= 44 && maxFloors >= 3) floorsVisible = 3;
  if (p >= 60 && maxFloors >= 4) floorsVisible = 4;

  if (p < 25) {
    return {
      id: 'foundations',
      label: 'Fondations',
      description: 'Tranchée fibre optique, châssis et bus d’alimentation basse tension.',
      foundations,
      steelFrame,
      slabs,
      scaffolding,
      masonry,
      windowsAndNet,
      roofTruss,
      floorsVisible,
    };
  }
  if (p < 55) {
    return {
      id: 'structure',
      label: 'Architecture',
      description: 'Montage des baies 19", fond de panier et squelette de calcul.',
      foundations,
      steelFrame,
      slabs,
      scaffolding,
      masonry,
      windowsAndNet,
      roofTruss,
      floorsVisible,
    };
  }
  if (p < 85) {
    return {
      id: 'masonry',
      label: 'Intégration',
      description: 'Installation des lames serveurs, modules logiciels et maillage neuronal.',
      foundations,
      steelFrame,
      slabs,
      scaffolding,
      masonry,
      windowsAndNet,
      roofTruss,
      floorsVisible,
    };
  }
  return {
    id: 'finishing',
    label: 'Production',
    description: 'Refroidissement actif, fibres déployées et flux continus entre pôles.',
    foundations,
    steelFrame,
    slabs,
    scaffolding,
    masonry,
    windowsAndNet,
    roofTruss,
    floorsVisible,
  };
}

export function getCraneTrolleyX(crane: CraneState): number {
  const reach = crane.minReach + crane.trolley * (crane.maxReach - crane.minReach);
  return crane.mastX + crane.jibDir * reach;
}

export function getCraneHookPosition(crane: CraneState): {
  trolleyX: number;
  hookX: number;
  hookY: number;
  cableLen: number;
} {
  const trolleyX = getCraneTrolleyX(crane);
  const cableLen = 24 + crane.cable * crane.maxCableDrop;
  const hookX = trolleyX + Math.sin(crane.swayAngle) * cableLen;
  const hookY = crane.jibY + 20 + Math.cos(crane.swayAngle) * cableLen;
  return { trolleyX, hookX, hookY, cableLen };
}

export function createInitialState(initialProgress = 68): SiteState {
  const cranes: CraneState[] = [
    {
      id: 'crane1',
      name: 'Grue 1',
      zone: 'Poste Logiciel',
      description: 'Déploiement de modules logiciels & bus PCIe (Zone A)',
      mastX: 280,
      jibY: 132,
      jibDir: 1,
      minReach: 52,
      maxReach: 470,
      counterJibLength: 108,
      maxCableDrop: 218,
      peakStyle: 'pointed',
      trolley: 0.44,
      trolleyVel: 0,
      cable: 0.34,
      cableVel: 0,
      swayAngle: 0,
      swayVel: 0,
      load: 'beam',
      beaconPhase: 0.2,
      cycleIndex: 0,
      cycleTimer: 0,
      manualTrolley: 0.44,
      manualCable: 0.34,
      waypoints: [
        { trolley: 0.34, cable: 0.72, load: 'beam', waitSeconds: 1.2 },
        { trolley: 0.34, cable: 0.26, load: 'beam', waitSeconds: 0.6 },
        { trolley: 0.78, cable: 0.26, load: 'beam', waitSeconds: 0.8 },
        { trolley: 0.78, cable: 0.48, load: 'beam', waitSeconds: 1.3 },
        { trolley: 0.78, cable: 0.22, load: null, waitSeconds: 0.5 },
        { trolley: 0.3, cable: 0.24, load: null, waitSeconds: 0.5 },
        { trolley: 0.3, cable: 0.74, load: 'bricks', waitSeconds: 1.2 },
        { trolley: 0.64, cable: 0.38, load: 'bricks', waitSeconds: 1.3 },
      ],
    },
    {
      id: 'crane2',
      name: 'Grue 2',
      zone: 'Cluster Serveurs',
      description: 'Levage de nœuds réseau & lames haute densité (Zone B)',
      mastX: 1205,
      jibY: 82,
      jibDir: 1,
      minReach: 54,
      maxReach: 465,
      counterJibLength: 106,
      maxCableDrop: 268,
      peakStyle: 'pointed',
      trolley: 0.56,
      trolleyVel: 0,
      cable: 0.26,
      cableVel: 0,
      swayAngle: 0,
      swayVel: 0,
      load: 'truss',
      beaconPhase: 1.4,
      cycleIndex: 0,
      cycleTimer: 0,
      manualTrolley: 0.56,
      manualCable: 0.26,
      waypoints: [
        { trolley: 0.66, cable: 0.24, load: 'truss', waitSeconds: 0.8 },
        { trolley: 0.66, cable: 0.4, load: 'truss', waitSeconds: 1.3 },
        { trolley: 0.66, cable: 0.2, load: null, waitSeconds: 0.5 },
        { trolley: 0.24, cable: 0.22, load: null, waitSeconds: 0.5 },
        { trolley: 0.24, cable: 0.7, load: 'concrete', waitSeconds: 1.3 },
        { trolley: 0.52, cable: 0.28, load: 'concrete', waitSeconds: 1.1 },
      ],
    },
    {
      id: 'crane3',
      name: 'Grue 3',
      zone: 'Cluster Serveurs',
      description: 'Insertion des baies 2U et modules redondants (Zone B)',
      mastX: 1925,
      jibY: 120,
      jibDir: -1,
      minReach: 48,
      maxReach: 410,
      counterJibLength: 100,
      maxCableDrop: 230,
      peakStyle: 'flattop',
      trolley: 0.48,
      trolleyVel: 0,
      cable: 0.36,
      cableVel: 0,
      swayAngle: 0,
      swayVel: 0,
      load: 'bricks',
      beaconPhase: 2.3,
      cycleIndex: 0,
      cycleTimer: 0,
      manualTrolley: 0.48,
      manualCable: 0.36,
      waypoints: [
        { trolley: 0.22, cable: 0.72, load: 'bricks', waitSeconds: 1.2 },
        { trolley: 0.22, cable: 0.24, load: 'bricks', waitSeconds: 0.6 },
        { trolley: 0.7, cable: 0.24, load: 'bricks', waitSeconds: 0.9 },
        { trolley: 0.7, cable: 0.42, load: 'bricks', waitSeconds: 1.4 },
        { trolley: 0.7, cable: 0.2, load: null, waitSeconds: 0.5 },
      ],
    },
    {
      id: 'crane4',
      name: 'Grue 4',
      zone: 'Moteur IA',
      description: 'Assemblage des GPU Tensor & dissipateurs (Zone C)',
      mastX: 2395,
      jibY: 180,
      jibDir: 1,
      minReach: 48,
      maxReach: 400,
      counterJibLength: 96,
      maxCableDrop: 175,
      peakStyle: 'flattop',
      trolley: 0.52,
      trolleyVel: 0,
      cable: 0.34,
      cableVel: 0,
      swayAngle: 0,
      swayVel: 0,
      load: 'beam',
      beaconPhase: 0.9,
      cycleIndex: 0,
      cycleTimer: 0,
      manualTrolley: 0.52,
      manualCable: 0.34,
      waypoints: [
        { trolley: 0.26, cable: 0.68, load: 'beam', waitSeconds: 1.2 },
        { trolley: 0.26, cable: 0.24, load: 'beam', waitSeconds: 0.6 },
        { trolley: 0.78, cable: 0.24, load: 'beam', waitSeconds: 0.8 },
        { trolley: 0.78, cable: 0.48, load: 'beam', waitSeconds: 1.3 },
        { trolley: 0.78, cable: 0.22, load: null, waitSeconds: 0.5 },
      ],
    },
  ];

  // Minimal 3 crisp engineers across the 3 computing poles
  const workers: WorkerState[] = [
    {
      id: 'w-foreman',
      name: 'Nadia Benali',
      role: 'foreman',
      description: 'Architecte logicielle · Conception & spécifications (Zone A)',
      x: 196,
      y: GROUND_Y,
      minX: 186,
      maxX: 210,
      facing: 1,
      speed: 0,
      phase: 0.2,
      helmetColor: '#FFFFFF',
      minProgress: 0,
    },
    {
      id: 'w-bricklayer',
      name: 'Antoine Lefèvre',
      role: 'bricklayer',
      description: 'Développeur logiciel · Intégration de l’interface & code (Zone A)',
      x: 472,
      y: getSiteFloorTopY(SITES[0], 1),
      minX: 438,
      maxX: 506,
      facing: 1,
      speed: 20,
      phase: 0.5,
      helmetColor: '#FFFFFF',
      minProgress: 30,
    },
    {
      id: 'w-welder',
      name: 'Moussa Diallo',
      role: 'welder',
      description: 'Ingénieur système · Soudure du fond de panier & bus (Zone B)',
      x: 1580,
      y: getSiteFloorTopY(SITES[1], 2),
      minX: 1550,
      maxX: 1610,
      facing: 1,
      speed: 0,
      phase: 0.4,
      helmetColor: '#111318',
      minProgress: 46,
    },
  ];

  // 5 logistics shuttles cycling data, wafers, blades and fiber reels between the 3 systems
  const trucks: TruckState[] = [
    {
      id: 'truck-mixer-1',
      name: 'Malaxeur de données 1',
      kind: 'mixer',
      routeLabel: 'Poste Logiciel ↔ Serveurs',
      description: 'Préparation et streaming continu des jeux de données vers le cluster',
      x: 980,
      y: GROUND_Y,
      minX: 245,
      maxX: 1640,
      dir: 1,
      speed: 78,
      wheelAngle: 0,
      drumAngle: 0,
      bedAngle: 0,
      exhaustTimer: 0,
      pauseTimer: 0,
      loaded: true,
    },
    {
      id: 'truck-dump-1',
      name: 'Benne à paquets 1',
      kind: 'dump',
      routeLabel: 'Serveurs ↔ Moteur IA',
      description: 'Déchargement continu des lots de paquets et composants vers la fibre',
      x: 2180,
      y: GROUND_Y,
      minX: 1460,
      maxX: 2880,
      dir: -1,
      speed: 88,
      wheelAngle: 0,
      drumAngle: 0,
      bedAngle: 0,
      exhaustTimer: 0.4,
      pauseTimer: 0,
      loaded: true,
    },
    {
      id: 'truck-flatbed',
      name: 'Plateau lames & GPU',
      kind: 'flatbed',
      routeLabel: 'Poste Logiciel ↔ Moteur IA',
      description: 'Transport de lames serveurs et barrettes haute fréquence sur tout le bus',
      x: 1940,
      y: GROUND_Y,
      minX: 120,
      maxX: 2880,
      dir: 1,
      speed: 102,
      wheelAngle: 0,
      drumAngle: 0,
      bedAngle: 0,
      exhaustTimer: 0.2,
      pauseTimer: 0,
      loaded: true,
    },
    {
      id: 'truck-dump-2',
      name: 'Benne à paquets 2',
      kind: 'dump',
      routeLabel: 'Poste Logiciel ↔ Serveurs',
      description: 'Navette de requêtes et artefacts compilés vers la baie centrale',
      x: 1120,
      y: GROUND_Y,
      minX: 340,
      maxX: 1290,
      dir: -1,
      speed: 68,
      wheelAngle: 0,
      drumAngle: 0,
      bedAngle: 0,
      exhaustTimer: 0.7,
      pauseTimer: 0,
      loaded: false,
    },
    {
      id: 'truck-mixer-2',
      name: 'Malaxeur de données 2',
      kind: 'mixer',
      routeLabel: 'Serveurs ↔ Moteur IA',
      description: 'Pipeline d’entraînement livrant les tenseurs normalisés au moteur IA',
      x: 2640,
      y: GROUND_Y,
      minX: 1710,
      maxX: 2860,
      dir: -1,
      speed: 74,
      wheelAngle: 0,
      drumAngle: 1.5,
      bedAngle: 0,
      exhaustTimer: 0.9,
      pauseTimer: 0,
      loaded: true,
    },
  ];

  return {
    time: 0,
    progress: initialProgress,
    autoAdvance: false,
    sites: SITES,
    cranes,
    workers,
    trucks,
    excavator: {
      id: 'excavator',
      name: 'Trancheuse fibre',
      description: 'Pose du fourreau fibre optique très haut débit (Zone C)',
      x: 3060,
      y: GROUND_Y,
      cyclePhase: 0.5,
      boomAngle: -0.34,
      stickAngle: 0.62,
      bucketAngle: 0.2,
      dustTimer: 0,
    },
    mixer: {
      id: 'mixer',
      name: 'Compilateur',
      description: 'Agrégation de sources et production de binaires (Zone A)',
      x: 356,
      y: GROUND_Y,
      drumAngle: 0,
    },
    forklift: {
      id: 'forklift',
      name: 'Chariot à lames SSD',
      description: 'Chargement de palettes NVMe et modules mémoire (Zone A)',
      x: 640,
      y: GROUND_Y,
      minX: 540,
      maxX: 740,
      facing: 1,
      speed: 26,
      forkHeight: 0.25,
      liftPhase: 0,
    },
    roller: {
      id: 'roller',
      name: 'Compresseur RAM',
      description: 'Compactage et alignement du bus entre serveurs et IA (Zone B)',
      x: 2020,
      y: GROUND_Y,
      minX: 1978,
      maxX: 2090,
      facing: 1,
      speed: 18,
      wheelAngle: 0,
    },
    particles: [],
    clouds: [
      { x: 180, y: 66, width: 124, height: 28, speed: 12 },
      { x: 660, y: 52, width: 146, height: 32, speed: 9 },
      { x: 1120, y: 78, width: 112, height: 24, speed: 14 },
      { x: 1570, y: 46, width: 162, height: 34, speed: 8 },
      { x: 2140, y: 72, width: 128, height: 26, speed: 11 },
      { x: 2705, y: 56, width: 148, height: 30, speed: 10 },
      { x: 3040, y: 88, width: 108, height: 24, speed: 13 },
    ],
    birds: [
      { x: 520, y: 104, speed: 28, wingPhase: 0, scale: 1.05 },
      { x: 566, y: 118, speed: 28, wingPhase: 1.4, scale: 0.88 },
      { x: 1480, y: 80, speed: 24, wingPhase: 2.2, scale: 1.0 },
      { x: 2460, y: 102, speed: 26, wingPhase: 0.8, scale: 0.96 },
    ],
    sparkTimer: 0,
    mixerPuffTimer: 0,
  };
}

export function cycleCraneLoad(load: CraneLoadType | null): CraneLoadType | null {
  const order: Array<CraneLoadType | null> = ['beam', 'bricks', 'concrete', 'truss', null];
  const idx = order.indexOf(load);
  return order[(idx + 1) % order.length];
}

function updateCrane(
  crane: CraneState,
  dt: number,
  isManual: boolean,
  manualInput: { trolleyDir: -1 | 0 | 1; cableDir: -1 | 0 | 1 }
): void {
  const prevVel = crane.trolleyVel;
  crane.beaconPhase += dt * 3.2;

  if (isManual) {
    if (manualInput.trolleyDir !== 0) {
      const normalizedDir = manualInput.trolleyDir * crane.jibDir;
      crane.manualTrolley = clamp(crane.manualTrolley + normalizedDir * 0.38 * dt, 0.05, 0.96);
    }
    if (manualInput.cableDir !== 0) {
      crane.manualCable = clamp(crane.manualCable + manualInput.cableDir * 0.45 * dt, 0.08, 0.92);
    }
    const tDiff = crane.manualTrolley - crane.trolley;
    crane.trolleyVel = clamp(tDiff * 4.5, -0.45, 0.45);
    crane.trolley = clamp(crane.trolley + crane.trolleyVel * dt, 0.05, 0.96);

    const cDiff = crane.manualCable - crane.cable;
    crane.cableVel = clamp(cDiff * 4.5, -0.55, 0.55);
    crane.cable = clamp(crane.cable + crane.cableVel * dt, 0.08, 0.92);
  } else {
    const wp = crane.waypoints[crane.cycleIndex];
    const tDiff = wp.trolley - crane.trolley;
    const cDiff = wp.cable - crane.cable;
    const tArrived = Math.abs(tDiff) < 0.012;
    const cArrived = Math.abs(cDiff) < 0.015;

    if (!tArrived) {
      const targetSpeed = Math.sign(tDiff) * Math.min(0.18, Math.abs(tDiff) * 1.9);
      crane.trolleyVel += (targetSpeed - crane.trolleyVel) * Math.min(1, dt * 4.0);
      crane.trolley = clamp(crane.trolley + crane.trolleyVel * dt, 0.05, 0.96);
    } else {
      crane.trolleyVel *= Math.max(0, 1 - dt * 6);
    }

    if (!cArrived) {
      const targetCableSpeed = Math.sign(cDiff) * Math.min(0.24, Math.abs(cDiff) * 2.1);
      crane.cableVel += (targetCableSpeed - crane.cableVel) * Math.min(1, dt * 4.5);
      crane.cable = clamp(crane.cable + crane.cableVel * dt, 0.08, 0.92);
    } else {
      crane.cableVel *= Math.max(0, 1 - dt * 6);
    }

    if (tArrived && cArrived) {
      crane.cycleTimer += dt;
      if (crane.cycleTimer >= wp.waitSeconds) {
        crane.cycleTimer = 0;
        crane.cycleIndex = (crane.cycleIndex + 1) % crane.waypoints.length;
        crane.load = crane.waypoints[crane.cycleIndex].load;
      }
    }

    crane.manualTrolley = crane.trolley;
    crane.manualCable = crane.cable;
  }

  const accel = (crane.trolleyVel - prevVel) / Math.max(dt, 0.001);
  const effectiveAccel = accel * crane.jibDir;
  const cableFactor = 0.65 + (1 - crane.cable) * 0.65;
  const springK = 14.0 * cableFactor;
  const damping = 2.6;
  const torque =
    -springK * crane.swayAngle -
    damping * crane.swayVel -
    clamp(effectiveAccel, -2.2, 2.2) * 0.55;
  crane.swayVel += torque * dt;
  crane.swayAngle = clamp(crane.swayAngle + crane.swayVel * dt, -0.34, 0.34);
}

function updateWorkers(state: SiteState, dt: number): void {
  for (const w of state.workers) {
    w.phase += dt * 4.2;
    if (w.speed > 0 && w.maxX > w.minX) {
      w.x += w.facing * w.speed * dt;
      if (w.x >= w.maxX) {
        w.x = w.maxX;
        w.facing = -1;
      } else if (w.x <= w.minX) {
        w.x = w.minX;
        w.facing = 1;
      }
    }
  }
}

function spawnParticle(
  state: SiteState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  kind: 'spark' | 'dust' | 'concrete'
): void {
  if (state.particles.length > 110) {
    state.particles.shift();
  }
  state.particles.push({ x, y, vx, vy, size, life: maxLife, maxLife, kind });
}

function updateTrucks(state: SiteState, dt: number): void {
  for (const t of state.trucks) {
    t.drumAngle += dt * 1.6;

    if (t.pauseTimer > 0) {
      t.pauseTimer = Math.max(0, t.pauseTimer - dt);
      // Dump truck tips bed briefly at endpoint to unload!
      if (t.kind === 'dump' && t.pauseTimer > 0.25) {
        const wave = Math.sin(((1.3 - t.pauseTimer) / 1.05) * Math.PI);
        t.bedAngle = Math.max(0, wave) * 0.42;
      } else {
        t.bedAngle *= Math.max(0, 1 - dt * 5);
      }
      if (t.pauseTimer === 0) {
        t.dir = t.dir === 1 ? -1 : 1;
        t.loaded = !t.loaded;
      }
      continue;
    }

    t.bedAngle *= Math.max(0, 1 - dt * 5);
    t.x += t.dir * t.speed * dt;
    t.wheelAngle += t.dir * t.speed * dt * 0.1;

    if (t.x >= t.maxX) {
      t.x = t.maxX;
      t.pauseTimer = t.kind === 'dump' ? 1.3 : 0.7;
    } else if (t.x <= t.minX) {
      t.x = t.minX;
      t.pauseTimer = t.kind === 'dump' ? 1.3 : 0.7;
    }

    // Crisp monochrome exhaust puffs while driving
    t.exhaustTimer += dt;
    if (t.exhaustTimer >= 0.48) {
      t.exhaustTimer = 0;
      const laneY = t.dir === 1 ? GROUND_Y + 30 : GROUND_Y + 18;
      const exX = t.x + t.dir * 14;
      const exY = laneY - 54;
      spawnParticle(state, exX, exY, -t.dir * 14, -14, 2.5, 0.72, 'dust');
    }
  }
}

function updateParticles(state: SiteState, dt: number): void {
  const welder = state.workers.find((w) => w.role === 'welder');
  if (welder && state.progress >= welder.minProgress) {
    state.sparkTimer += dt;
    if (state.sparkTimer >= 0.09) {
      state.sparkTimer = 0;
      const sx = welder.x + welder.facing * 16;
      const sy = welder.y - 18;
      for (let i = 0; i < 3; i++) {
        const angle = -Math.PI * 0.8 + ((i * 0.43 + ((state.time * 7) % 1)) * Math.PI * 1.1);
        const speed = 36 + (i * 22 + ((state.time * 83) % 32));
        spawnParticle(
          state,
          sx,
          sy,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 14,
          1.4,
          0.34,
          'spark'
        );
      }
    }
  }

  state.mixerPuffTimer += dt;
  if (state.mixerPuffTimer >= 1.2) {
    state.mixerPuffTimer = 0;
    spawnParticle(state, state.mixer.x + 12, state.mixer.y - 34, 8, -14, 2.6, 0.9, 'concrete');
  }

  const exc = state.excavator;
  exc.dustTimer += dt;
  if (Math.sin(exc.cyclePhase) < -0.5 && exc.dustTimer >= 0.28) {
    exc.dustTimer = 0;
    spawnParticle(state, exc.x - 62, exc.y + 4, -14, -22, 2.8, 0.8, 'dust');
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') {
      p.vy += 150 * dt;
    } else {
      p.vy -= 4 * dt;
      p.size += dt * 3;
    }
  }
}

export function stepSimulation(
  state: SiteState,
  rawDt: number,
  controls: SimulationControls
): void {
  if (controls.paused) return;
  const dt = Math.min(rawDt, 0.05) * controls.speed;
  state.time += dt;

  if (state.autoAdvance) {
    state.progress += dt * 3.4;
    if (state.progress > 100) state.progress = 0;
  }

  for (const crane of state.cranes) {
    updateCrane(crane, dt, controls.mode === crane.id, controls.manualInput);
  }
  updateWorkers(state, dt);
  updateTrucks(state, dt);

  state.mixer.drumAngle += dt * 1.9;

  const fl = state.forklift;
  fl.liftPhase += dt * 1.25;
  fl.forkHeight = 0.14 + (Math.sin(fl.liftPhase) * 0.5 + 0.5) * 0.62;
  fl.x += fl.facing * fl.speed * dt;
  if (fl.x >= fl.maxX) {
    fl.x = fl.maxX;
    fl.facing = -1;
  } else if (fl.x <= fl.minX) {
    fl.x = fl.minX;
    fl.facing = 1;
  }

  const rl = state.roller;
  rl.x += rl.facing * rl.speed * dt;
  rl.wheelAngle += rl.facing * rl.speed * dt * 0.14;
  if (rl.x >= rl.maxX) {
    rl.x = rl.maxX;
    rl.facing = -1;
  } else if (rl.x <= rl.minX) {
    rl.x = rl.minX;
    rl.facing = 1;
  }

  const exc = state.excavator;
  exc.cyclePhase += dt * 1.15;
  exc.boomAngle = -0.34 + Math.sin(exc.cyclePhase) * 0.14;
  exc.stickAngle = 0.62 + Math.cos(exc.cyclePhase) * 0.22;
  exc.bucketAngle = 0.2 + Math.sin(exc.cyclePhase - 0.7) * 0.36;

  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.width > WORLD_W + 40) {
      cloud.x = -cloud.width - 20;
    }
  }

  for (const bird of state.birds) {
    bird.x += bird.speed * dt;
    bird.wingPhase += dt * 5.6;
    if (bird.x > WORLD_W + 60) {
      bird.x = -40;
    }
  }

  updateParticles(state, dt);
}

export function getTruckCount(state: SiteState): number {
  return state.trucks.length;
}

export function hitTestSiteObject(
  worldX: number,
  worldY: number,
  state: SiteState
): SelectedEntity | null {
  // Moving trucks (easy clickable targets across both foreground lanes)
  for (const t of state.trucks) {
    const laneY = t.dir === 1 ? GROUND_Y + 30 : GROUND_Y + 18;
    if (Math.abs(worldX - t.x) <= 56 && worldY >= laneY - 62 && worldY <= laneY + 10) {
      return {
        kind: 'truck',
        id: t.id,
        title: t.name,
        role: t.routeLabel,
        detail: t.description,
      };
    }
  }

  // Workers
  for (const w of state.workers) {
    if (state.progress < w.minProgress) continue;
    if (Math.abs(worldX - w.x) <= 18 && worldY >= w.y - 48 && worldY <= w.y + 8) {
      return {
        kind: 'worker',
        id: w.id,
        title: w.name,
        role: roleLabel(w.role),
        detail: w.description,
      };
    }
  }

  // Cranes
  for (const crane of state.cranes) {
    const mastHit = Math.abs(worldX - crane.mastX) <= 22 && worldY >= crane.jibY - 26 && worldY <= GROUND_Y;
    const jibLeft =
      crane.jibDir === 1
        ? crane.mastX - crane.counterJibLength
        : crane.mastX - crane.maxReach;
    const jibRight =
      crane.jibDir === 1
        ? crane.mastX + crane.maxReach
        : crane.mastX + crane.counterJibLength;
    const jibHit = worldX >= jibLeft && worldX <= jibRight && Math.abs(worldY - crane.jibY) <= 22;
    const hook = getCraneHookPosition(crane);
    const hookHit = Math.abs(worldX - hook.hookX) <= 30 && Math.abs(worldY - hook.hookY) <= 26;
    if (mastHit || jibHit || hookHit) {
      return {
        kind: 'crane',
        id: crane.id,
        title: `${crane.name} (${crane.zone})`,
        role: crane.load ? `Charge : ${loadLabel(crane.load)}` : 'Crochet libre',
        detail: crane.description,
      };
    }
  }

  // Forklift
  const fl = state.forklift;
  if (Math.abs(worldX - fl.x) <= 32 && worldY >= fl.y - 56 && worldY <= fl.y + 8) {
    return { kind: 'forklift', id: fl.id, title: fl.name, role: 'Manutention', detail: fl.description };
  }

  // Roller
  const rl = state.roller;
  if (Math.abs(worldX - rl.x) <= 30 && worldY >= rl.y - 50 && worldY <= rl.y + 8) {
    return { kind: 'roller', id: rl.id, title: rl.name, role: 'Compactage', detail: rl.description };
  }

  // Excavator
  const exc = state.excavator;
  if (worldX >= exc.x - 84 && worldX <= exc.x + 48 && worldY >= exc.y - 84 && worldY <= exc.y + 10) {
    return { kind: 'excavator', id: exc.id, title: exc.name, role: 'Terrassement', detail: exc.description };
  }

  // Mixer
  const m = state.mixer;
  if (Math.abs(worldX - m.x) <= 28 && worldY >= m.y - 54 && worldY <= m.y + 8) {
    return { kind: 'mixer', id: m.id, title: m.name, role: 'Malaxage', detail: m.description };
  }

  // Git branch totem (far left)
  if (worldX >= 10 && worldX <= 54 && worldY >= GROUND_Y - 82 && worldY <= GROUND_Y) {
    return {
      kind: 'git',
      id: 'git',
      title: 'Arbre Git',
      role: 'Versioning',
      detail: 'Branches parallèles, revues de code et intégration continue vers le noyau.',
    };
  }

  // Database cylinder stack (corridor A <-> B)
  if (worldX >= 936 && worldX <= 1034 && worldY >= GROUND_Y - 102 && worldY <= GROUND_Y) {
    return {
      kind: 'db',
      id: 'db',
      title: 'Base de données SQL',
      role: 'Stockage',
      detail: 'Cluster relationnel répliqué reliant le poste logiciel aux serveurs.',
    };
  }

  // CPU / SoC microchip monument (corridor B <-> C)
  if (worldX >= 2145 && worldX <= 2241 && worldY >= GROUND_Y - 102 && worldY <= GROUND_Y) {
    return {
      kind: 'cpu',
      id: 'cpu',
      title: 'Processeur / SoC',
      role: 'Bas niveau',
      detail: 'Architecture matérielle, gestion mémoire et exécution temps réel.',
    };
  }

  // Fiber optic cable spool
  if (Math.hypot(worldX - 2292, worldY - (GROUND_Y - 22)) <= 30) {
    return {
      kind: 'reel',
      id: 'reel',
      title: 'Touret fibre optique',
      role: 'Réseau',
      detail: 'Câblage très haut débit alimentant le moteur IA et la tranchée est.',
    };
  }

  // Site cabin
  if (worldX >= 64 && worldX <= 174 && worldY >= GROUND_Y - 68 && worldY <= GROUND_Y) {
    return {
      kind: 'cabin',
      id: 'algeco',
      title: 'Noyau Dev',
      role: 'Zone A',
      detail: 'Dépôt Git, spécifications système et orchestration de l’infrastructure.',
    };
  }

  // Systems / computing sites
  for (const s of state.sites) {
    if (worldX >= s.left && worldX <= s.right && worldY >= 145 && worldY <= GROUND_Y) {
      return {
        kind: 'site',
        id: s.id,
        title: s.label,
        role: getStageForProgress(clamp(state.progress + s.progressOffset, 0, 100), s.floorHeights.length).label,
        detail: `Pôle système actif relié au bus de données et aux navettes logistiques.`,
      };
    }
  }

  return null;
}

export function loadLabel(load: CraneLoadType | null): string {
  switch (load) {
    case 'beam':
      return 'Bus PCIe / CPU';
    case 'bricks':
      return 'Lame serveur 2U';
    case 'concrete':
      return 'Bloc GPU Tensor';
    case 'truss':
      return 'Nœud neuronal';
    default:
      return 'Aucune';
  }
}

export function roleLabel(role: WorkerState['role']): string {
  switch (role) {
    case 'foreman':
      return 'Architecte logicielle';
    case 'bricklayer':
      return 'Développeur logiciel';
    case 'welder':
      return 'Ingénieur système';
  }
}

export function getModeLabel(mode: ControlMode): string {
  switch (mode) {
    case 'auto':
      return 'Automatique';
    case 'crane1':
      return 'Grue 1';
    case 'crane2':
      return 'Grue 2';
    case 'crane3':
      return 'Grue 3';
    case 'crane4':
      return 'Grue 4';
  }
}
