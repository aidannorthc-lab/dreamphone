import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Camera,
  Check,
  Cpu,
  Crosshair,
  Fingerprint,
  HardDrive,
  Headphones,
  Magnet,
  Monitor,
  Palette,
  Radar,
  Radio,
  RotateCcw,
  Ruler,
  ScanFace,
  Sliders,
  Sparkles,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  CAMERA_AUX_SENSORS,
  COLORWAYS,
  COOLING_OPTIONS,
  DEFAULT_CONFIG,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  EXTRA_CAMERAS,
  FRAMES,
  GLYPH_COLORS,
  GLYPH_STYLES,
  HAPTICS_OPTIONS,
  MAGSAFE_RING_SPEC,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  SOCS,
  SOC_VISUAL_STYLES,
  SPEAKER_OPTIONS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  USB_OPTIONS,
  WALLPAPERS,
  WIRELESS_CHARGING,
  findById,
} from '../data/components';
import {
  CameraIslandFinish,
  CameraLayoutStyle,
  ComputedPhone,
  EdgeProfile,
  FrontCameraCutout,
  GlyphStyleId,
  PhoneConfig,
} from '../types';
import { ComponentSoundKind, soundEngine } from '../utils/soundEngine';

export interface GuidedStepMeta {
  index: number;
  id: 'size' | 'cameras' | 'chipset' | 'battery' | 'display' | 'materials' | 'extras';
  shortLabel: string;
  title: string;
  subtitle: string;
  optional?: boolean;
  icon: React.ReactNode;
}

export const GUIDED_STEPS: GuidedStepMeta[] = [
  {
    index: 0,
    id: 'size',
    shortLabel: 'Size',
    title: 'Size, Shape & Rails',
    subtitle: 'Choose your footprint, side rail metal, edge contour, and corner curve.',
    icon: <Ruler className="h-3.5 w-3.5" />,
  },
  {
    index: 1,
    id: 'cameras',
    shortLabel: 'Cameras',
    title: 'Camera Optics & Layout',
    subtitle: 'Mount your main, ultrawide, and zoom sensors plus rear island geometry.',
    icon: <Camera className="h-3.5 w-3.5" />,
  },
  {
    index: 2,
    id: 'chipset',
    shortLabel: 'Chipset',
    title: 'Silicon, Memory & Cooling',
    subtitle: 'Install the SoC, RAM/storage, and cooling plate inside the X-Ray cavity.',
    icon: <Cpu className="h-3.5 w-3.5" />,
  },
  {
    index: 3,
    id: 'battery',
    shortLabel: 'Battery',
    title: 'Battery & Wireless Power',
    subtitle: 'Dial target capacity and cell chemistry — watch chassis thickness adapt live.',
    icon: <BatteryCharging className="h-3.5 w-3.5" />,
  },
  {
    index: 4,
    id: 'display',
    shortLabel: 'Screen',
    title: 'Screen, Cutout & Unlock',
    subtitle: 'Snap on your display panel, biometric unlock method, and lock screen.',
    icon: <Monitor className="h-3.5 w-3.5" />,
  },
  {
    index: 5,
    id: 'materials',
    shortLabel: 'Style',
    title: 'Rear Finish, Color & Glyphs',
    subtitle: 'Optional: pick rear backplate material, colorway finish, and Glyph LEDs.',
    optional: true,
    icon: <Palette className="h-3.5 w-3.5" />,
  },
  {
    index: 6,
    id: 'extras',
    shortLabel: 'Extras',
    title: 'Niche Hardware & I/O',
    subtitle: 'Optional: tune haptics, speakers, USB-C speed, and legacy ports.',
    optional: true,
    icon: <Sliders className="h-3.5 w-3.5" />,
  },
];

const EDGE_PROFILES: { id: EdgeProfile; label: string; sub: string }[] = [
  { id: 'flat', label: 'Flat Slab', sub: 'Crisp sharp rails' },
  { id: 'chamfered', label: 'Chamfered', sub: '45° diamond cut' },
  { id: 'contoured', label: 'Contoured', sub: 'Soft curved grip' },
];

const CUTOUT_OPTIONS: { id: FrontCameraCutout; label: string; sub: string }[] = [
  { id: 'punch-hole', label: 'Punch-Hole', sub: 'Compact dot' },
  { id: 'dynamic-pill', label: 'Dynamic Pill', sub: '3D Face ID' },
  { id: 'under-display', label: 'Under-Display', sub: 'Seamless glass' },
];

const CAMERA_LAYOUTS: { id: CameraLayoutStyle; label: string; sub: string }[] = [
  { id: 'corner-matrix', label: 'Corner Matrix', sub: 'Square island' },
  { id: 'vertical-pill', label: 'Vertical Pill', sub: 'Slim strip' },
  { id: 'full-visor', label: 'Full Visor', sub: 'Left-aligned bar' },
  { id: 'circular-deco', label: 'Circular Ring', sub: 'Center deco' },
  { id: 'frameless-rings', label: 'Frameless', sub: 'Floating rings' },
];

const CAMERA_ISLAND_FINISHES: { id: CameraIslandFinish; label: string; sub: string }[] = [
  { id: 'all-glass', label: 'All Glass', sub: 'Obsidian visor' },
  { id: 'match-rail', label: 'Match Rail', sub: 'Brushed metal' },
  { id: 'match-back', label: 'Match Back', sub: 'Blended shell' },
];

interface GuidedBuilderPanelProps {
  stepIndex: number;
  config: PhoneConfig;
  computed: ComputedPhone;
  onSelectStep: (idx: number) => void;
  onUpdateConfig: (patch: Partial<PhoneConfig>) => void;
  onFinishBuild: () => void;
  onBackToStart: () => void;
}

export const GuidedBuilderPanel: React.FC<GuidedBuilderPanelProps> = ({
  stepIndex,
  config,
  computed,
  onSelectStep,
  onUpdateConfig,
  onFinishBuild,
  onBackToStart,
}) => {
  const step = GUIDED_STEPS[stepIndex] ?? GUIDED_STEPS[0];
  const nextStep = GUIDED_STEPS[stepIndex + 1];
  const isLastCoreStep = stepIndex === 4;
  const isFinalStep = stepIndex === GUIDED_STEPS.length - 1;
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  // Reset options list scroll to top whenever advancing/jumping to another step
  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [stepIndex]);

  const updateWithSound = (patch: Partial<PhoneConfig>, soundKind: ComponentSoundKind) => {
    soundEngine.playComponentSwap(soundKind);
    onUpdateConfig(patch);
  };

  const resetMaterialsToDefault = () => {
    soundEngine.playUndo();
    onUpdateConfig({
      backMaterialId: DEFAULT_CONFIG.backMaterialId,
      colorwayId: DEFAULT_CONFIG.colorwayId,
      customBackHex: null,
      customFrameHex: null,
      glyphStyle: DEFAULT_CONFIG.glyphStyle,
      glyphColorHex: DEFAULT_CONFIG.glyphColorHex,
      glyphBrightness: DEFAULT_CONFIG.glyphBrightness,
    });
  };

  const resetExtrasToDefault = () => {
    soundEngine.playUndo();
    onUpdateConfig({
      hapticsId: DEFAULT_CONFIG.hapticsId,
      speakerId: DEFAULT_CONFIG.speakerId,
      usbId: DEFAULT_CONFIG.usbId,
      hasHeadphoneJack: DEFAULT_CONFIG.hasHeadphoneJack,
      hasMicroSd: DEFAULT_CONFIG.hasMicroSd,
      hasSatelliteSos: DEFAULT_CONFIG.hasSatelliteSos,
    });
  };

  const activeSoc = findById(SOCS, config.socId);
  const activeCooling = findById(COOLING_OPTIONS, config.coolingId);
  const activePanel = findById(DISPLAY_PANELS, config.displayPanelId);
  const hasFaceId = config.frontCameraCutout === 'dynamic-pill';
  const missingBiometricUnlock = !hasFaceId && !config.hasUltrasonicFp;

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200/90 bg-white/96 dark:border-slate-800 dark:bg-[#10161e]">
      {/* === TOP PROGRESS STEPPER === */}
      <div className="border-b border-slate-200/90 px-4 pt-3 pb-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#0f62fe]/12 px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              Step {stepIndex + 1} / {GUIDED_STEPS.length}
            </span>
            {step.optional ? (
              <span className="rounded-md bg-amber-500/12 px-2 py-0.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Optional
              </span>
            ) : (
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Core Hardware
              </span>
            )}
          </div>

          {stepIndex >= 4 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playModeSwitch();
                onFinishBuild();
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[#0f62fe] transition hover:bg-[#0f62fe]/10 dark:text-sky-400 dark:hover:bg-sky-500/15"
              title="Keep smart defaults for remaining steps and find your closest real phone"
            >
              <Sparkles className="h-3 w-3" />
              <span>Skip to Match</span>
            </button>
          )}
        </div>

        {/* Clickable 7-Step Progress Strip */}
        <div className="mt-2.5 grid grid-cols-7 gap-1">
          {GUIDED_STEPS.map((s) => {
            const active = s.index === stepIndex;
            const completed = s.index < stepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(true);
                  onSelectStep(s.index);
                }}
                title={`${s.index + 1}. ${s.title}`}
                className="group flex flex-col items-center gap-1 text-center"
              >
                <div
                  className={`h-1.5 w-full rounded-full transition-all ${
                    active
                      ? 'bg-[#0f62fe] dark:bg-sky-400'
                      : completed
                        ? 'bg-emerald-500/80 dark:bg-emerald-400/80'
                        : s.optional
                          ? 'bg-slate-200/80 group-hover:bg-slate-300 dark:bg-slate-800 dark:group-hover:bg-slate-700'
                          : 'bg-slate-200 group-hover:bg-slate-300 dark:bg-slate-700/80 dark:group-hover:bg-slate-600'
                  }`}
                />
                <span
                  className={`font-mono-tech text-[9.5px] leading-none transition-colors ${
                    active
                      ? 'font-bold text-[#0f62fe] dark:text-sky-400'
                      : completed
                        ? 'font-medium text-slate-600 dark:text-slate-300'
                        : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                  }`}
                >
                  {s.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Step Title */}
        <div className="mt-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              {step.icon}
            </span>
            <h2 className="text-base font-bold tracking-tight">{step.title}</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {step.subtitle}
          </p>
        </div>
      </div>

      {/* === SCROLLABLE STEP OPTIONS BODY === */}
      <div ref={scrollBodyRef} className="thin-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {/* STEP 1: SIZE, SHAPE & RAIL MATERIAL */}
        {step.id === 'size' && (
          <>
            <SectionGroup label="Display Diagonal & Footprint">
              <div className="grid grid-cols-2 gap-2">
                {DISPLAY_SIZES.map((sz) => {
                  const selected = config.displaySizeId === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updateWithSound({ displaySizeId: sz.id }, 'metal')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {sz.label}
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
                        )}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {sz.activeWidthMm.toFixed(0)}×{sz.activeHeightMm.toFixed(0)}mm · {sz.aspectLabel}
                      </div>
                      <div className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                        {sz.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Side Rail Material">
              <div className="grid grid-cols-3 gap-2">
                {FRAMES.map((fr) => {
                  const selected = config.frameId === fr.id;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => updateWithSound({ frameId: fr.id }, 'metal')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {fr.shortName}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] font-semibold text-[#0f62fe] dark:text-sky-400">
                        ${fr.bomCost}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {fr.weightG}g · {fr.wallMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Side Rail Profile">
              <div className="grid grid-cols-3 gap-2">
                {EDGE_PROFILES.map((ep) => {
                  const selected = config.edgeProfile === ep.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => updateWithSound({ edgeProfile: ep.id }, 'metal')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {ep.label}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {ep.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup
              label="Corner Rounding"
              rightText={`R${config.cornerRadiusMm.toFixed(1)} mm`}
            >
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <input
                  type="range"
                  min={4}
                  max={13}
                  step={0.5}
                  value={config.cornerRadiusMm}
                  onChange={(e) => {
                    soundEngine.playSliderTick();
                    onUpdateConfig({ cornerRadiusMm: parseFloat(e.target.value) });
                  }}
                  className="tech-slider w-full"
                />
                <div className="mt-1.5 flex justify-between font-mono-tech text-[10px] text-slate-400">
                  <span>Boxy Ultra (4mm)</span>
                  <span>Balanced (9mm)</span>
                  <span>Pebble (13mm)</span>
                </div>
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 2: CAMERA OPTICS & LAYOUT (LAYOUT AT TOP + 4TH OPTIONAL EXTRA CAMERA!) */}
        {step.id === 'cameras' && (
          <>
            <SectionGroup label="Camera Island Layout">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {CAMERA_LAYOUTS.map((ly) => {
                  const selected = config.cameraLayout === ly.id;
                  return (
                    <button
                      key={ly.id}
                      type="button"
                      onClick={() => updateWithSound({ cameraLayout: ly.id }, 'optics')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {ly.label}
                      </div>
                      <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                        {ly.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2">
                <QuickToggleRow
                  label="Standardize Lens Ring Sizes"
                  sub="Uniform outer CNC bezels while keeping true inner lens apertures"
                  checked={config.uniformLensRings}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ uniformLensRings: checked });
                  }}
                />
              </div>
            </SectionGroup>

            <SectionGroup
              label="Camera Island Finish"
              rightText={
                config.cameraLayout === 'frameless-rings' ? 'Plateau Layouts Only' : undefined
              }
            >
              <div className="grid grid-cols-3 gap-1.5">
                {CAMERA_ISLAND_FINISHES.map((fin) => {
                  const selected = config.cameraIslandFinish === fin.id;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() =>
                        updateWithSound(
                          { cameraIslandFinish: fin.id },
                          fin.id === 'match-rail' ? 'metal' : 'glass'
                        )
                      }
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {fin.label}
                      </div>
                      <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                        {fin.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Main Camera Sensor">
              <div className="space-y-1.5">
                {MAIN_CAMERAS.map((cam) => {
                  const selected = config.mainCameraId === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => updateWithSound({ mainCameraId: cam.id }, 'optics')}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {cam.name}
                        </span>
                        <span className="font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${cam.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {cam.sensorSize} · {cam.megapixels}MP · Z-height {cam.zHeightMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Ultrawide Lens">
              <div className="grid grid-cols-1 gap-1.5">
                {ULTRAWIDE_CAMERAS.map((uw) => {
                  const selected = config.ultrawideId === uw.id;
                  return (
                    <button
                      key={uw.id}
                      type="button"
                      onClick={() => updateWithSound({ ultrawideId: uw.id }, 'optics')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {uw.name}
                        </div>
                        <div className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          {uw.sensorSize}
                        </div>
                      </div>
                      <span className="font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {uw.bomCost === 0 ? '$0' : `+$${uw.bomCost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Telephoto / Periscope Zoom">
              <div className="grid grid-cols-1 gap-1.5">
                {TELEPHOTO_CAMERAS.map((tele) => {
                  const selected = config.telephotoId === tele.id;
                  return (
                    <button
                      key={tele.id}
                      type="button"
                      onClick={() => updateWithSound({ telephotoId: tele.id }, 'optics')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {tele.name}
                        </div>
                        <div className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          {tele.zoomLabel} · {tele.isPeriscope ? 'Folded Prism' : 'Direct Optics'}
                        </div>
                      </div>
                      <span className="font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {tele.bomCost === 0 ? '$0' : `+$${tele.bomCost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="4th Optional Extra Camera" rightText="Macro / Depth / Dual-Zoom">
              <div className="grid grid-cols-1 gap-1.5">
                {EXTRA_CAMERAS.map((ex) => {
                  const selected = config.extraCameraId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => updateWithSound({ extraCameraId: ex.id }, 'optics')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {ex.name}
                        </div>
                        <div className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          {ex.roleLabel}
                          {ex.score === 0 && ex.bomCost > 0
                            ? ' · +0 Optics (gimmick)'
                            : ex.score > 0
                              ? ` · +${ex.score} Optics`
                              : ''}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {ex.bomCost === 0 ? '$0' : `+$${ex.bomCost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Auxiliary Optical Sensors">
              <div className="space-y-1.5">
                <QuickToggleRow
                  icon={<Radar className="h-3.5 w-3.5 text-indigo-500" />}
                  label={`${CAMERA_AUX_SENSORS.lidar.name} (+$${CAMERA_AUX_SENSORS.lidar.bomCost})`}
                  sub="Instant night portrait depth & AR mapping"
                  checked={config.hasLidarScanner}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLidarScanner: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<Crosshair className="h-3.5 w-3.5 text-rose-500" />}
                  label={`${CAMERA_AUX_SENSORS.laserAf.name} (+$${CAMERA_AUX_SENSORS.laserAf.bomCost})`}
                  sub="Dual-aperture IR focus lock in low light"
                  checked={config.hasLaserAutofocus}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLaserAutofocus: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<Thermometer className="h-3.5 w-3.5 text-amber-500" />}
                  label={`${CAMERA_AUX_SENSORS.tempSensor.name} (+$${CAMERA_AUX_SENSORS.tempSensor.bomCost})`}
                  sub="Non-contact thermopile surface temperature array"
                  checked={config.hasTempSensor}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasTempSensor: checked });
                  }}
                />
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 3: CHIPSET, MEMORY & COOLING (BRIGHT DISTINCT SILICON BADGES!) */}
        {step.id === 'chipset' && (
          <>
            <SectionGroup label="System-on-Chip (SoC)">
              <div className="space-y-2">
                {SOCS.map((soc) => {
                  const selected = config.socId === soc.id;
                  const chipStyle = SOC_VISUAL_STYLES[soc.id] ?? SOC_VISUAL_STYLES['sd-7pg3'];
                  return (
                    <button
                      key={soc.id}
                      type="button"
                      onClick={() => updateWithSound({ socId: soc.id }, 'silicon')}
                      className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      {/* Bright Keynote Silicon Die Tile */}
                      <div
                        className="relative flex h-11 w-11 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-white/30 shadow-md"
                        style={{
                          background: chipStyle.cssGradient,
                          boxShadow: selected
                            ? `0 4px 14px ${chipStyle.glowHex}55`
                            : `0 2px 8px ${chipStyle.glowHex}30`,
                        }}
                      >
                        <div className="pointer-events-none absolute inset-[2px] rounded-[9px] bg-slate-950/35" />
                        <span className="relative z-10 font-mono-tech text-[7.5px] font-bold tracking-wider text-white/85">
                          {chipStyle.badgeTop}
                        </span>
                        <span className="relative z-10 text-xs font-extrabold leading-none tracking-tight text-white drop-shadow-xs">
                          {chipStyle.badgeMain}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {soc.name}
                          </span>
                          <span className="shrink-0 font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                            ${soc.bomCost}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          <span>{soc.processNm}</span>
                          <span>·</span>
                          <span>Score {soc.perfScore}/100</span>
                          <span>·</span>
                          <span>{soc.tdpW}W</span>
                          {soc.stackedPcb && (
                            <span className="rounded bg-emerald-500/15 px-1 text-[8.5px] font-bold text-emerald-700 dark:text-emerald-300">
                              Stacked PCB
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                          {soc.notes}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="RAM & Storage">
              <div className="grid grid-cols-2 gap-2">
                {MEMORY_OPTIONS.map((mem) => {
                  const selected = config.memoryId === mem.id;
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => updateWithSound({ memoryId: mem.id }, 'silicon')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {mem.label}
                        </span>
                        <span className="font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${mem.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {mem.spec}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup
              label="Thermal Cooling"
              rightText={`${computed.thermalHeadroomPct}% headroom`}
            >
              <div className="space-y-1.5">
                {COOLING_OPTIONS.map((cool) => {
                  const selected = config.coolingId === cool.id;
                  const isDefault = cool.id === DEFAULT_CONFIG.coolingId;
                  return (
                    <button
                      key={cool.id}
                      type="button"
                      onClick={() => updateWithSound({ coolingId: cool.id }, 'metal')}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                          <span>{cool.name}</span>
                          {isDefault && (
                            <span className="rounded bg-slate-200 px-1 py-0.5 font-mono-tech text-[8.5px] font-semibold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          {cool.coolingCapacityW}W dissipation · +{cool.thicknessMm}mm
                        </div>
                      </div>
                      <span className="font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                        ${cool.bomCost}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                Active thermal balance: {activeCooling.coolingCapacityW}W cooling vs {activeSoc.tdpW}W SoC TDP
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 4: BATTERY & WIRELESS POWER */}
        {step.id === 'battery' && (
          <>
            <SectionGroup
              label="Target Battery Capacity"
              rightText={`${config.targetBatteryMah.toLocaleString()} mAh`}
            >
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono-tech text-xl font-extrabold text-[#0f62fe] dark:text-sky-400">
                    {config.targetBatteryMah.toLocaleString()} mAh
                  </span>
                  <span className="font-mono-tech text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    ~{computed.estimatedSotHours} hrs SoT
                  </span>
                </div>
                <input
                  type="range"
                  min={3200}
                  max={7000}
                  step={100}
                  value={config.targetBatteryMah}
                  onChange={(e) => {
                    soundEngine.playSliderTick();
                    onUpdateConfig({ targetBatteryMah: parseInt(e.target.value, 10) });
                  }}
                  className="tech-slider w-full"
                />
                <div className="mt-1.5 flex justify-between font-mono-tech text-[10px] text-slate-400">
                  <span>3,200 (Ultra-Slim)</span>
                  <span>5,000 (Flagship)</span>
                  <span>7,000 (Endurance)</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/80 pt-2 font-mono-tech text-[10.5px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span>Solved Energy: {computed.batteryEnergyWh} Wh</span>
                  <span>Cell Depth: {computed.batteryThicknessMm} mm</span>
                </div>
              </div>
            </SectionGroup>

            <SectionGroup label="Battery Chemistry">
              <div className="space-y-1.5">
                {BATTERY_CHEMISTRIES.map((chem) => {
                  const selected = config.batteryChemistryId === chem.id;
                  return (
                    <button
                      key={chem.id}
                      type="button"
                      onClick={() => updateWithSound({ batteryChemistryId: chem.id }, 'battery')}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {chem.name}
                        </span>
                        <span className="font-mono-tech text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {chem.energyDensityWhL} Wh/L
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        {chem.notes}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Wireless Charging & Magnets">
              <div className="grid grid-cols-3 gap-1.5">
                {WIRELESS_CHARGING.map((wOpt) => {
                  const selected = config.wirelessChargingId === wOpt.id;
                  return (
                    <button
                      key={wOpt.id}
                      type="button"
                      onClick={() => updateWithSound({ wirelessChargingId: wOpt.id }, 'battery')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {wOpt.watts === 0 ? 'Wired Only' : `${wOpt.watts}W Qi`}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {wOpt.bomCost === 0 ? '$0' : `+$${wOpt.bomCost}`}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2">
                <QuickToggleRow
                  icon={<Magnet className="h-3.5 w-3.5 text-sky-500" />}
                  label={`MagSafe / Qi2 Magnet Ring (+$${MAGSAFE_RING_SPEC.bomCost})`}
                  sub={`N52 alignment ring (+${MAGSAFE_RING_SPEC.thicknessMm}mm · +${MAGSAFE_RING_SPEC.weightG}g)`}
                  checked={config.hasMagSafe}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('battery');
                    onUpdateConfig({ hasMagSafe: checked });
                  }}
                />
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 5: DISPLAY, SCREEN & UNLOCK METHOD (AFTER BATTERY!) */}
        {step.id === 'display' && (
          <>
            <SectionGroup label="Display Panel Technology">
              <div className="space-y-2">
                {DISPLAY_PANELS.map((panel) => {
                  const selected = config.displayPanelId === panel.id;
                  return (
                    <button
                      key={panel.id}
                      type="button"
                      onClick={() => updateWithSound({ displayPanelId: panel.id }, 'glass')}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {panel.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[11px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${panel.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {panel.refreshRate} · {panel.brightnessNits} nits · {panel.bezelSideMm}mm bezel
                      </div>
                      <div className="mt-1 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                        {panel.notes}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Front Camera Cutout">
              <div className="grid grid-cols-3 gap-2">
                {CUTOUT_OPTIONS.map((c) => {
                  const selected = config.frontCameraCutout === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateWithSound({ frontCameraCutout: c.id }, 'glass')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {c.label}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {c.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            {/* UNLOCK METHOD (UNDER SCREEN) + WARNING IF NEITHER FACE ID NOR FINGERPRINT */}
            <SectionGroup
              label="Biometric Unlock Method"
              rightText={
                hasFaceId && config.hasUltrasonicFp
                  ? 'Face ID + FP'
                  : hasFaceId
                    ? '3D Face ID'
                    : config.hasUltrasonicFp
                      ? 'Ultrasonic FP'
                      : 'PIN Only'
              }
            >
              <div className="space-y-1.5">
                <QuickToggleRow
                  icon={<ScanFace className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
                  label="3D Face ID (Dynamic Pill)"
                  sub={
                    hasFaceId
                      ? 'Active via Dynamic Pill structured-light IR array'
                      : 'Enable to switch cutout to Dynamic Pill with 3D Face ID'
                  }
                  checked={hasFaceId}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('glass');
                    onUpdateConfig({
                      frontCameraCutout: checked ? 'dynamic-pill' : 'punch-hole',
                    });
                  }}
                />
                <QuickToggleRow
                  icon={<Fingerprint className="h-3.5 w-3.5 text-cyan-500" />}
                  label="Ultrasonic Under-Display Fingerprint (+$11)"
                  sub={
                    activePanel.type === 'LCD'
                      ? 'Incompatible with IPS LCD — switch to an OLED panel'
                      : 'Fast 3D ultrasonic biometric unlock beneath the glass'
                  }
                  checked={config.hasUltrasonicFp}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasUltrasonicFp: checked });
                  }}
                />

                {missingBiometricUnlock && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/70 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/12 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <div className="font-bold">No Biometric Unlock Selected</div>
                      <p className="mt-0.5 leading-snug opacity-90">
                        Neither Dynamic Pill (3D Face ID) nor Ultrasonic Fingerprint is enabled —
                        your phone will unlock with PIN/passcode only.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </SectionGroup>

            <SectionGroup label="Lock Screen Wallpaper">
              <div className="grid grid-cols-3 gap-2">
                {WALLPAPERS.map((wp) => {
                  const selected = config.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => updateWithSound({ wallpaperId: wp.id }, 'glass')}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-md border border-black/15"
                        style={{ background: wp.previewGradient }}
                      />
                      <span className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                        {wp.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 6: OPTIONAL REAR FINISH, COLORWAY & GLYPHS */}
        {step.id === 'materials' && (
          <>
            <OptionalBanner
              text="Rear materials & finishes have clean defaults ready — customize what you like or jump straight to your Closest Match."
              onReset={resetMaterialsToDefault}
            />

            <SectionGroup label="Rear Back Panel Material">
              <div className="grid grid-cols-2 gap-1.5">
                {BACK_MATERIALS.map((bm) => {
                  const selected = config.backMaterialId === bm.id;
                  return (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => updateWithSound({ backMaterialId: bm.id }, 'glass')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {bm.shortName}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${bm.bomCost}
                        </span>
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {bm.weightG}g · {bm.thicknessMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Colorway Finish">
              <div className="grid grid-cols-3 gap-2">
                {COLORWAYS.map((cw) => {
                  const selected =
                    !config.customBackHex && !config.customFrameHex && config.colorwayId === cw.id;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      onClick={() =>
                        updateWithSound(
                          {
                            colorwayId: cw.id,
                            customBackHex: null,
                            customFrameHex: null,
                          },
                          'glass'
                        )
                      }
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border-2"
                        style={{ backgroundColor: cw.backHex, borderColor: cw.frameHex }}
                      />
                      <span className="truncate text-[10.5px] font-semibold text-slate-800 dark:text-slate-100">
                        {cw.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Rear Glyph LED Interface">
              <div className="grid grid-cols-2 gap-1.5">
                {GLYPH_STYLES.map((gs) => {
                  const selected = config.glyphStyle === gs.id;
                  return (
                    <button
                      key={gs.id}
                      type="button"
                      onClick={() =>
                        updateWithSound({ glyphStyle: gs.id as GlyphStyleId }, 'glyph')
                      }
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {gs.name}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {gs.bomCost === 0 ? '$0' : `+$${gs.bomCost}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {config.glyphStyle !== 'none' && (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
                  <span className="font-mono-tech text-[10px] font-semibold uppercase text-slate-500">
                    LED Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    {GLYPH_COLORS.map((gc) => {
                      const active = config.glyphColorHex === gc.hex;
                      return (
                        <button
                          key={gc.id}
                          type="button"
                          title={gc.name}
                          onClick={() => updateWithSound({ glyphColorHex: gc.hex }, 'glyph')}
                          className={`h-5 w-5 rounded-full border-2 transition ${
                            active ? 'scale-115 border-slate-900 dark:border-white' : 'border-black/15'
                          }`}
                          style={{ backgroundColor: gc.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </SectionGroup>
          </>
        )}

        {/* STEP 7: OPTIONAL NICHE HARDWARE & I/O */}
        {step.id === 'extras' && (
          <>
            <OptionalBanner
              text="Fine-tune niche modules below, or keep smart defaults for anything you don't want to sweat."
              onReset={resetExtrasToDefault}
            />

            <SectionGroup label="Haptics Motor" rightText="Default: Z-Axis">
              <div className="grid grid-cols-2 gap-2">
                {HAPTICS_OPTIONS.map((hap) => {
                  const selected = config.hapticsId === hap.id;
                  return (
                    <button
                      key={hap.id}
                      type="button"
                      onClick={() => updateWithSound({ hapticsId: hap.id }, 'haptics')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {hap.id === 'z-axis' ? 'Z-Axis Coin' : 'X-Axis Flagship'}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        ${hap.bomCost} · {hap.weightG}g
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Speakers & USB-C" rightText="Smart defaults active">
              <div className="grid grid-cols-3 gap-1.5">
                {SPEAKER_OPTIONS.map((spk) => {
                  const selected = config.speakerId === spk.id;
                  return (
                    <button
                      key={spk.id}
                      type="button"
                      onClick={() => updateWithSound({ speakerId: spk.id }, 'io')}
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {spk.id === 'mono' ? 'Mono' : spk.id === 'hybrid-stereo' ? 'Hybrid Stereo' : 'Dual Front'}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        ${spk.bomCost}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {USB_OPTIONS.map((usb) => {
                  const selected = config.usbId === usb.id;
                  return (
                    <button
                      key={usb.id}
                      type="button"
                      onClick={() => updateWithSound({ usbId: usb.id }, 'io')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900 dark:text-white">
                        <Zap className="h-3 w-3 text-[#0f62fe] dark:text-sky-400" />
                        {usb.speedLabel}
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                        ${usb.bomCost}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Enthusiast Ports & Comms">
              <div className="space-y-1.5">
                <QuickToggleRow
                  icon={<Headphones className="h-3.5 w-3.5 text-rose-500" />}
                  label="3.5mm Hi-Fi Headphone Jack (+$4)"
                  sub="Claims bottom I/O bay space & dedicated DAC"
                  checked={config.hasHeadphoneJack}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasHeadphoneJack: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<HardDrive className="h-3.5 w-3.5 text-violet-500" />}
                  label="microSDXC Expansion Slot (+$4)"
                  sub="Adds hybrid tray & internal reader cage"
                  checked={config.hasMicroSd}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasMicroSd: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<Radio className="h-3.5 w-3.5 text-emerald-500" />}
                  label="Satellite SOS Modem (+$14)"
                  sub="Off-grid emergency messaging antenna"
                  checked={config.hasSatelliteSos}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasSatelliteSos: checked });
                  }}
                />
              </div>
            </SectionGroup>
          </>
        )}
      </div>

      {/* === STICKY STEP NAVIGATION FOOTER === */}
      <div className="border-t border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#0d131c]">
        {isLastCoreStep ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playModeSwitch();
                onFinishBuild();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f62fe] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Keep Defaults &amp; Find My Match</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(false);
                  onSelectStep(stepIndex - 1);
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(true);
                  onSelectStep(stepIndex + 1);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-[#0f62fe]/40 hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
              >
                <span>Customize Style &amp; Extras</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playDropdown(false);
                if (stepIndex === 0) {
                  onBackToStart();
                } else {
                  onSelectStep(stepIndex - 1);
                }
              }}
              className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{stepIndex === 0 ? 'Welcome' : 'Back'}</span>
            </button>

            {isFinalStep ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playModeSwitch();
                  onFinishBuild();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0f62fe] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Find My Closest Match</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(true);
                  onSelectStep(stepIndex + 1);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f62fe] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <span>Next: {nextStep?.shortLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

const SectionGroup: React.FC<{
  label: string;
  rightText?: string;
  children: React.ReactNode;
}> = ({ label, rightText, children }) => (
  <div>
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {rightText && (
        <span className="font-mono-tech text-[10px] font-semibold text-[#0f62fe] dark:text-sky-400">
          {rightText}
        </span>
      )}
    </div>
    {children}
  </div>
);

const OptionalBanner: React.FC<{ text: string; onReset: () => void }> = ({ text, onReset }) => (
  <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 p-2.5 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
    <p className="leading-snug">{text}</p>
    <button
      type="button"
      onClick={onReset}
      className="mt-1.5 inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-amber-800 underline decoration-amber-400 underline-offset-2 hover:text-amber-950 dark:text-amber-300"
    >
      <RotateCcw className="h-3 w-3" />
      <span>Reset this step to smart defaults</span>
    </button>
  </div>
);

const QuickToggleRow: React.FC<{
  icon?: React.ReactNode;
  label: string;
  sub: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ icon, label, sub, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
      checked
        ? 'border-[#0f62fe]/45 bg-[#0f62fe]/[0.06] dark:border-sky-400/45 dark:bg-sky-500/12'
        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-0.5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
        {sub}
      </div>
    </div>
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#0f62fe] dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);
