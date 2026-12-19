export type ControlMode = 'auto' | 'crane1' | 'crane2' | 'crane3' | 'crane4';

export type CraneId = 'crane1' | 'crane2' | 'crane3' | 'crane4';

export type CraneLoadType = 'beam' | 'bricks' | 'concrete' | 'truss';

export type BuildStageId = 'foundations' | 'structure' | 'masonry' | 'finishing';

export interface BuildStageInfo {
  id: BuildStageId;
  label: string;
  description: string;
  foundations: number;
  steelFrame: number;
  slabs: number;
  scaffolding: number;
  masonry: number;
  windowsAndNet: number;
  roofTruss: number;
  floorsVisible: number;
}

export interface CraneWayPoint {
  trolley: number;
  cable: number;
  load: CraneLoadType | null;
  waitSeconds: number;
}

export interface CraneState {
  id: CraneId;
  name: string;
  zone: string;
  description: string;
  mastX: number;
  jibY: number;
  jibDir: 1 | -1;
  minReach: number;
  maxReach: number;
  counterJibLength: number;
  maxCableDrop: number;
  peakStyle: 'pointed' | 'flattop';
  trolley: number;
  trolleyVel: number;
  cable: number;
  cableVel: number;
  swayAngle: number;
  swayVel: number;
  load: CraneLoadType | null;
  beaconPhase: number;
  cycleIndex: number;
  cycleTimer: number;
  waypoints: CraneWayPoint[];
  manualTrolley: number;
  manualCable: number;
}

export type WorkerRole = 'foreman' | 'bricklayer' | 'welder';

export interface WorkerState {
  id: string;
  name: string;
  role: WorkerRole;
  description: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  facing: 1 | -1;
  speed: number;
  phase: number;
  helmetColor: string;
  minProgress: number;
}

export type TruckKind = 'mixer' | 'dump' | 'flatbed';

export interface TruckState {
  id: string;
  name: string;
  kind: TruckKind;
  routeLabel: string;
  description: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  speed: number;
  wheelAngle: number;
  drumAngle: number;
  bedAngle: number;
  exhaustTimer: number;
  pauseTimer: number;
  loaded: boolean;
}

export interface BuildingSiteConfig {
  id: 'siteA' | 'siteB' | 'siteC';
  label: string;
  kind: 'workstation' | 'serverRack' | 'aiCore';
  left: number;
  right: number;
  bays: number;
  floorHeights: number[];
  slabThickness: number;
  progressOffset: number; // subtle staging difference across sites
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'dust' | 'concrete';
}

export interface CloudState {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

export interface BirdState {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  scale: number;
}

export interface ExcavatorState {
  id: 'excavator';
  name: string;
  description: string;
  x: number;
  y: number;
  cyclePhase: number;
  boomAngle: number;
  stickAngle: number;
  bucketAngle: number;
  dustTimer: number;
}

export interface MixerState {
  id: 'mixer';
  name: string;
  description: string;
  x: number;
  y: number;
  drumAngle: number;
}

export interface ForkliftState {
  id: 'forklift';
  name: string;
  description: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  facing: 1 | -1;
  speed: number;
  forkHeight: number;
  liftPhase: number;
}

export interface RollerState {
  id: 'roller';
  name: string;
  description: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  facing: 1 | -1;
  speed: number;
  wheelAngle: number;
}

export interface SelectedEntity {
  kind:
    | 'crane'
    | 'worker'
    | 'truck'
    | 'excavator'
    | 'mixer'
    | 'forklift'
    | 'roller'
    | 'cabin'
    | 'site'
    | 'db'
    | 'cpu'
    | 'reel'
    | 'git';
  id: string;
  title: string;
  role: string;
  detail: string;
}

export interface SiteState {
  time: number;
  progress: number;
  autoAdvance: boolean;
  sites: BuildingSiteConfig[];
  cranes: CraneState[];
  workers: WorkerState[];
  trucks: TruckState[];
  excavator: ExcavatorState;
  mixer: MixerState;
  forklift: ForkliftState;
  roller: RollerState;
  particles: Particle[];
  clouds: CloudState[];
  birds: BirdState[];
  sparkTimer: number;
  mixerPuffTimer: number;
}

export interface SimulationControls {
  paused: boolean;
  speed: 1 | 2;
  mode: ControlMode;
  manualInput: {
    trolleyDir: -1 | 0 | 1;
    cableDir: -1 | 0 | 1;
  };
}
