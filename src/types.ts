export type AppMode = 'build' | 'sandbox' | 'challenges';
export type BuildPhase = 'start' | 'steps' | 'scanning' | 'reveal';
export type RenderMode = 'cad' | 'realistic';
export type StudioLightingPreset = 'clean-studio' | 'dramatic-rim' | 'warm-daylight' | 'tech-cool';
export type CameraPreset =
  | 'iso-rear'
  | 'iso-front'
  | 'front'
  | 'back'
  | 'side'
  | 'bottom'
  | 'exploded';

export type ConfigTab =
  | 'size'
  | 'cameras'
  | 'chipset'
  | 'battery'
  | 'display'
  | 'materials'
  | 'extras';

export type EdgeProfile = 'flat' | 'chamfered' | 'contoured';
export type FrontCameraCutout = 'punch-hole' | 'dynamic-pill' | 'under-display';
export type CameraLayoutStyle =
  | 'corner-matrix'
  | 'vertical-pill'
  | 'pill-visor'
  | 'rear-screen'
  | 'circular-deco'
  | 'frameless-rings';
export type CameraIslandFinish = 'all-glass' | 'match-rail' | 'match-back';
export type BackTextureKind =
  | 'matte-glass'
  | 'glossy-glass'
  | 'eco-leather'
  | 'aramid'
  | 'polycarbonate'
  | 'transparent-glass';

export type GlyphStyleId = 'none' | 'minimal-ring' | 'nothing-matrix' | 'cyber-bars';

export type WallpaperStyleId =
  | 'titanium-wave'
  | 'aurora-mesh'
  | 'topo-cad'
  | 'solar-horizon'
  | 'obsidian-rings'
  | 'botanical-glass';

export interface WallpaperOption {
  id: WallpaperStyleId;
  name: string;
  subtitle: string;
  previewGradient: string;
}

export type PartCategory =
  | 'display'
  | 'frame'
  | 'back'
  | 'soc'
  | 'pcb'
  | 'cooling'
  | 'camera-main'
  | 'camera-uw'
  | 'camera-tele'
  | 'camera-extra'
  | 'camera-selfie'
  | 'earpiece'
  | 'flex-cable'
  | 'battery'
  | 'wireless'
  | 'usb'
  | 'speaker'
  | 'haptics'
  | 'jack'
  | 'microsd'
  | 'fingerprint';

export interface DisplaySizeOption {
  id: string;
  label: string;
  inches: number;
  aspectLabel: string;
  activeWidthMm: number;
  activeHeightMm: number;
  sizePriceFactor: number;
  sizePowerFactor: number;
  sizeWeightFactor: number;
  tagline: string;
}

export interface DisplayPanelOption {
  id: string;
  name: string;
  shortName: string;
  type: 'LCD' | 'OLED';
  refreshRate: string;
  brightnessNits: number;
  bomCost: number;
  stackMm: number;
  bezelSideMm: number;
  bezelTopMm: number;
  bezelBottomMm: number;
  powerW: number;
  weightG: number;
  notes: string;
}

export interface FrameOption {
  id: string;
  name: string;
  shortName: string;
  bomCost: number;
  wallMm: number;
  weightG: number;
  ipRating: string;
  passiveThermalW: number;
  metalness: number;
  roughness: number;
  notes: string;
}

export interface BackMaterialOption {
  id: string;
  name: string;
  shortName: string;
  textureKind: BackTextureKind;
  bomCost: number;
  thicknessMm: number;
  weightG: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  notes: string;
}

export interface SocOption {
  id: string;
  name: string;
  vendor: string;
  processNm: string;
  bomCost: number;
  perfScore: number; // 0-100
  tdpW: number;
  avgPowerW: number;
  pcbAreaMm2: number;
  stackedPcb: boolean;
  weightG: number;
  notes: string;
}

export interface MemoryOption {
  id: string;
  label: string;
  ramGb: number;
  storageGb: number;
  spec: string;
  bomCost: number;
  weightG: number;
  extraPcbAreaMm2: number;
}

export interface CoolingOption {
  id: string;
  name: string;
  shortName: string;
  bomCost: number;
  thicknessMm: number;
  weightG: number;
  coolingCapacityW: number;
  coverageRatio: number; // 0.25 to 0.75 visual size
  notes: string;
}

export interface MainCameraOption {
  id: string;
  name: string;
  sensorSize: string;
  megapixels: number;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  zHeightMm: number;
  lensDiameterMm: number;
  weightG: number;
  score: number;
  notes: string;
}

export interface UltrawideOption {
  id: string;
  name: string;
  sensorSize: string;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  zHeightMm: number;
  lensDiameterMm: number;
  weightG: number;
  score: number;
  notes: string;
}

export interface TelephotoOption {
  id: string;
  name: string;
  zoomLabel: string;
  isPeriscope: boolean;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  zHeightMm: number;
  lensDiameterMm: number;
  weightG: number;
  score: number;
  notes: string;
}

export interface ExtraCameraOption {
  id: string;
  name: string;
  roleLabel: string;
  isPeriscope: boolean;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  zHeightMm: number;
  lensDiameterMm: number;
  weightG: number;
  score: number;
  notes: string;
}

export interface PhoneRadarScores {
  performance: number; // 0-100 (chip throttled by thermal headroom)
  camera: number; // 0-100
  display: number; // 0-100
  value: number; // 0-100 (inverse to retail price)
  battery: number; // 0-100
}

export interface BatteryChemistryOption {
  id: string;
  name: string;
  shortName: string;
  energyDensityWhL: number;
  nominalVoltage: number;
  costPerMah: number;
  weightPerMahG: number;
  maxChargeW: number;
  notes: string;
}

export interface WirelessChargingOption {
  id: string;
  name: string;
  watts: number;
  hasMagnets: boolean;
  bomCost: number;
  thicknessMm: number;
  weightG: number;
  notes: string;
}

export interface HapticsOption {
  id: string;
  name: string;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  weightG: number;
  notes: string;
}

export interface SpeakerOption {
  id: string;
  name: string;
  isStereo: boolean;
  frontFacing: boolean;
  bomCost: number;
  boxWidthMm: number;
  boxHeightMm: number;
  extraBezelMm: number;
  weightG: number;
  notes: string;
}

export interface UsbOption {
  id: string;
  name: string;
  speedLabel: string;
  bomCost: number;
  widthMm: number;
  heightMm: number;
  weightG: number;
}

export interface ColorwayOption {
  id: string;
  name: string;
  frameHex: string;
  backHex: string;
  accentHex: string;
  islandHex: string;
}

export interface PhoneConfig {
  displaySizeId: string;
  displayPanelId: string;
  cornerRadiusMm: number; // 3 (boxy) to 13 (pebble)
  edgeProfile: EdgeProfile;
  frontCameraCutout: FrontCameraCutout;
  frameId: string;
  backMaterialId: string;
  colorwayId: string;
  wallpaperId: WallpaperStyleId;
  customBackHex: string | null;
  customFrameHex: string | null;
  socId: string;
  memoryId: string;
  coolingId: string;
  cameraLayout: CameraLayoutStyle;
  cameraIslandFinish: CameraIslandFinish;
  uniformLensRings: boolean;
  mainCameraId: string;
  ultrawideId: string;
  telephotoId: string;
  extraCameraId: string;
  hasLidarScanner: boolean;
  hasLaserAutofocus: boolean;
  hasTempSensor: boolean;
  glyphStyle: GlyphStyleId;
  glyphColorHex: string;
  glyphBrightness: number; // 0.2 to 1.0
  batteryChemistryId: string;
  targetBatteryMah: number;
  wirelessChargingId: string;
  hasMagSafe: boolean;
  hapticsId: string;
  speakerId: string;
  usbId: string;
  hasHeadphoneJack: boolean;
  hasMicroSd: boolean;
  hasUltrasonicFp: boolean;
  hasSatelliteSos: boolean;
}

export interface Box3D {
  x: number; // center X in mm
  y: number; // center Y in mm
  z: number; // center Z in mm (assembled)
  w: number; // width X in mm
  h: number; // height Y in mm
  d: number; // depth Z in mm
}

export interface PartPlacement {
  id: string;
  category: PartCategory;
  label: string;
  specText: string;
  bomCost: number;
  weightG: number;
  box: Box3D;
  cadColor: string;
  explodeZOffset: number; // additional Z shift at explode=1 (in mm)
  shape?: 'box' | 'cylinder-x' | 'cylinder-y' | 'cylinder-z' | 'coil' | 'l-pcb';
  extra?: {
    lensDiameterMm?: number;
    outerRingDiameterMm?: number;
    isPeriscope?: boolean;
    hasMagnets?: boolean;
    pcbSecondaryBox?: Box3D;
  };
}

export interface EngineeringWarning {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
}

export interface CostBreakdownItem {
  label: string;
  cost: number;
  color: string;
}

export interface ComputedPhone {
  // Outer physical specs (mm)
  bodyWidthMm: number;
  bodyHeightMm: number;
  bodyThicknessMm: number;
  cameraBumpMm: number;
  totalThicknessWithBumpMm: number;
  cornerRadiusMm: number;

  // Screen active area (mm)
  screenWidthMm: number;
  screenHeightMm: number;
  screenCornerRadiusMm: number;
  screenOffsetYMm: number; // slight shift if bottom chin > top bezel
  screenToBodyRatio: number;
  bezelWidthMm: number; // side display bezel width (mm)

  // Internal cavity (mm)
  cavityWidthMm: number;
  cavityHeightMm: number;
  batteryWidthMm: number;
  batteryHeightMm: number;
  batteryThicknessMm: number;
  batteryEnergyWh: number;
  internalFillPercent: number;

  // Camera island outer geometry (mm)
  cameraIsland: {
    style: CameraLayoutStyle;
    x: number;
    y: number;
    w: number;
    h: number;
    cornerRadiusMm: number;
    protrusionMm: number;
    flashPos: { x: number; y: number };
    lidarPos: { x: number; y: number } | null;
    laserAfPos: { x: number; y: number } | null;
    tempSensorPos: { x: number; y: number } | null;
    micPos: { x: number; y: number };
    rearScreenBox?: {
      x: number;
      y: number;
      w: number;
      h: number;
      cornerRadiusMm: number;
    } | null;
  };

  // Engineering metrics
  totalWeightG: number;
  bomCostUsd: number;
  estimatedRetailUsd: number;
  costBreakdown: CostBreakdownItem[];
  estimatedSotHours: number;
  thermalHeadroomPct: number;
  coolingCapacityW: number;
  socTdpW: number;
  cameraScore: number;
  performanceScore: number;
  thermalThrottlePenalty: number;
  radarScores: PhoneRadarScores;

  // 3D placements
  parts: PartPlacement[];

  // Feasibility checks
  warnings: EngineeringWarning[];
  isFeasible: boolean;
}

export interface ChallengeRule {
  label: string;
  check: (config: PhoneConfig, computed: ComputedPhone) => boolean;
  actualText: (config: PhoneConfig, computed: ComputedPhone) => string;
}

export interface Challenge {
  id: string;
  title: string;
  subtitle: string;
  difficulty: 'Standard' | 'Hard' | 'Expert';
  description: string;
  badgeColor: string;
  rules: ChallengeRule[];
}

export interface RealPhoneSpec {
  id: string;
  name: string;
  brand: string;
  year: number;
  priceUsd: number;
  screenInches: number;
  thicknessMm: number;
  cameraBumpMm: number;
  weightG: number;
  batteryMah: number;
  perfTier: number; // 0-100
  cameraScore: number; // 0-150 scale matching computed.cameraScore
  hasWireless: boolean;
  hasTelephoto: boolean;
  hasPeriscope: boolean;
  hasHeadphoneJack: boolean;
  hasMicroSd: boolean;
  frameMaterial: 'polycarbonate' | 'aluminum' | 'titanium';
  summary: string;
}
