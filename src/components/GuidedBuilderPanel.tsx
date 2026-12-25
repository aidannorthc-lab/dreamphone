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
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  EXTRA_CAMERAS,
  FACE_ID_BOM_COST,
  FRAMES,
  GLYPH_COLORS,
  GLYPH_STYLES,
  HAPTICS_OPTIONS,
  MAGSAFE_RING_SPEC,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  REAR_SCREEN_SPEC,
  SOCS,
  SOC_VISUAL_STYLES,
  SPEAKER_OPTIONS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  USB_OPTIONS,
  WALLPAPERS,
  WIRELESS_CHARGING,
  findById,
  getScaledFrameBomCost,
  getScaledFrameWeightG,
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
import { useCurrency } from '../utils/currency';
import { ComponentSoundKind, soundEngine } from '../utils/soundEngine';
import { useSheetDrag } from '../utils/useSheetDrag';
import { StudioFinishPicker } from './StudioFinishPicker';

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
    subtitle: 'Mount main, ultrawide, zoom, and auxiliary sensors plus island style.',
    icon: <Camera className="h-3.5 w-3.5" />,
  },
  {
    index: 2,
    id: 'chipset',
    shortLabel: 'Chipset',
    title: 'Silicon, RAM & Cooling',
    subtitle: 'Install the processor, memory tier, and thermal cooling plate.',
    icon: <Cpu className="h-3.5 w-3.5" />,
  },
  {
    index: 3,
    id: 'battery',
    shortLabel: 'Battery',
    title: 'Battery & Wireless Power',
    subtitle: 'Dial target capacity and cell chemistry — chassis thickness adapts live.',
    icon: <BatteryCharging className="h-3.5 w-3.5" />,
  },
  {
    index: 4,
    id: 'display',
    shortLabel: 'Screen',
    title: 'Screen, Cutout & Unlock',
    subtitle: 'Snap on your display panel, biometric unlock method, and wallpaper.',
    icon: <Monitor className="h-3.5 w-3.5" />,
  },
  {
    index: 5,
    id: 'materials',
    shortLabel: 'Style',
    title: 'Finish, Color & Glyphs',
    subtitle: 'Pick rear backplate material, colorway finish, and Glyph LEDs.',
    optional: true,
    icon: <Palette className="h-3.5 w-3.5" />,
  },
  {
    index: 6,
    id: 'extras',
    shortLabel: 'Extras',
    title: 'Haptics, Audio & I/O',
    subtitle: 'Tune haptic motor, speakers, USB-C speed, and enthusiast ports.',
    optional: true,
    icon: <Sliders className="h-3.5 w-3.5" />,
  },
];

const EDGE_PROFILES: { id: EdgeProfile; label: string; sub: string }[] = [
  { id: 'flat', label: 'Flat Slab', sub: 'Sharp rails' },
  { id: 'chamfered', label: 'Chamfered', sub: '45° cut' },
  { id: 'contoured', label: 'Contoured', sub: 'Soft grip' },
];

const CUTOUT_OPTIONS: { id: FrontCameraCutout; label: string; costUsd: number; suffix: string }[] = [
  { id: 'punch-hole', label: 'Punch-Hole', costUsd: 0, suffix: 'Dot' },
  { id: 'dynamic-pill', label: 'Dynamic Pill', costUsd: FACE_ID_BOM_COST, suffix: 'Face ID' },
  { id: 'under-display', label: 'Under-Glass', costUsd: 16, suffix: 'Hidden' },
];

const CAMERA_LAYOUTS: { id: CameraLayoutStyle; label: string; costUsd?: number }[] = [
  { id: 'corner-matrix', label: 'Corner Matrix' },
  { id: 'vertical-pill', label: 'Vertical' },
  { id: 'pill-visor', label: 'Pill Visor' },
  { id: 'rear-screen', label: 'Rear Screen', costUsd: REAR_SCREEN_SPEC.bomCost },
  { id: 'circular-deco', label: 'Circular' },
  { id: 'frameless-rings', label: 'Frameless' },
];

const CAMERA_ISLAND_FINISHES: { id: CameraIslandFinish; label: string }[] = [
  { id: 'all-glass', label: 'All Glass' },
  { id: 'match-rail', label: 'Match Rail' },
  { id: 'match-back', label: 'Match Back' },
];

const MAIN_CAM_LABELS: Record<string, string> = {
  imx882: 'Sony IMX882',
  lyt700: 'Sony LYT-700C OIS',
  'hp2-200': 'Samsung HP2',
  'lyt900-1in': 'Sony LYT-900 1"',
};

const UW_CAM_LABELS: Record<string, string> = {
  'uw-none': 'None',
  'uw-12mp': '12MP Ultrawide',
  'uw-48mp': '48MP Macro UW',
  'uw-imx858': 'Sony IMX858 50MP',
};

const TELE_CAM_LABELS: Record<string, string> = {
  'tele-none': 'None',
  'tele-3x': '3x Optical Tele',
  'tele-5x-peri': '5x Periscope',
  'tele-200mp-peri': '200MP Periscope',
};

const EXTRA_CAM_LABELS: Record<string, string> = {
  'extra-none': 'None',
  'extra-2mp-macro': '2MP Macro',
  'extra-2mp-depth': '2MP Depth',
  'extra-2x-portrait': '2x Portrait',
  'extra-3x-tele': '3x Optical Tele',
  'extra-10x-peri': '10x Super-Tele',
};

const PANEL_HIGHLIGHTS: Record<string, string> = {
  'ips-60': 'Backlight chin · No ultrasonic FP',
  'oled-90': 'Smooth 90Hz midrange contrast',
  'ltpo-m13': '1Hz LTPO power saver · slim bezels',
  'ltpo-m15-micro': 'Tandem · 0.72mm micro-bezel · 4500 nit',
};

const SOC_SHORT: Record<string, string> = {
  'sd-6g3': 'SD 6 Gen 3',
  'sd-7pg3': 'SD 7+ Gen 3',
  'tensor-g4': 'Tensor G4',
  'dimensity-9400': 'MTK D9400',
  'sd-8-elite': 'SD 8 Elite',
  a19: 'A19',
  'a20-pro': 'A20 Pro',
};

interface GuidedBuilderPanelProps {
  stepIndex: number;
  config: PhoneConfig;
  computed: ComputedPhone;
  isMobileCollapsed?: boolean;
  onSetMobileCollapsed?: (collapsed: boolean) => void;
  onSelectStep: (idx: number) => void;
  onUpdateConfig: (patch: Partial<PhoneConfig>) => void;
  onFinishBuild: () => void;
  onBackToStart: () => void;
}

export const GuidedBuilderPanel: React.FC<GuidedBuilderPanelProps> = ({
  stepIndex,
  config,
  computed,
  isMobileCollapsed = false,
  onSetMobileCollapsed,
  onSelectStep,
  onUpdateConfig,
  onFinishBuild,
  onBackToStart,
}) => {
  const { formatPrice, formatDelta } = useCurrency();
  const step = GUIDED_STEPS[stepIndex] ?? GUIDED_STEPS[0];
  const nextStep = GUIDED_STEPS[stepIndex + 1];
  const isLastCoreStep = stepIndex === 4;
  const isFinalStep = stepIndex === GUIDED_STEPS.length - 1;
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const { dragOffsetY, didDragRef, onPointerDown: handleHeaderPointerDown } = useSheetDrag({
    enabled: Boolean(onSetMobileCollapsed),
    minOffset: isMobileCollapsed ? -28 : -8,
    maxOffset: isMobileCollapsed ? 8 : 28,
    onRelease: (dy) => {
      if (!isMobileCollapsed && dy > 26) {
        onSetMobileCollapsed?.(true);
      } else if (isMobileCollapsed && dy < -26) {
        onSetMobileCollapsed?.(false);
      }
    },
  });

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [stepIndex]);

  const updateWithSound = (patch: Partial<PhoneConfig>, soundKind: ComponentSoundKind) => {
    soundEngine.playComponentSwap(soundKind);
    onUpdateConfig(patch);
  };

  const activeSize = findById(DISPLAY_SIZES, config.displaySizeId);
  const activeSoc = findById(SOCS, config.socId);
  const activeCooling = findById(COOLING_OPTIONS, config.coolingId);
  const activePanel = findById(DISPLAY_PANELS, config.displayPanelId);
  const activeMainCam = findById(MAIN_CAMERAS, config.mainCameraId);
  const activeBackMat = findById(BACK_MATERIALS, config.backMaterialId);
  const activeColorway = findById(COLORWAYS, config.colorwayId);
  const currentBackHex = config.customBackHex ?? activeColorway.backHex;
  const currentFrameHex = config.customFrameHex ?? activeColorway.frameHex;
  const hasCustomColor = Boolean(config.customBackHex || config.customFrameHex);
  const cameraFitConflict = computed.warnings.find((w) => w.id === 'camera-layout-conflict');
  const hasFaceId = config.frontCameraCutout === 'dynamic-pill';
  const missingBiometricUnlock = !hasFaceId && !config.hasUltrasonicFp;

  const thermalTone: 'good' | 'warn' | 'bad' =
    computed.thermalHeadroomPct >= 80
      ? 'good'
      : computed.thermalHeadroomPct >= 65
        ? 'warn'
        : 'bad';

  return (
    <aside
      style={dragOffsetY !== 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined}
      className="flex h-full w-full flex-col border-r border-slate-200/90 bg-slate-50/60 transition-transform duration-150 md:transform-none dark:border-slate-800 dark:bg-[#0e141c]"
    >
      {/* === COMPACT MERGED STEPPER + DRAGGABLE MOBILE TOP BAR === */}
      <div
        onPointerDown={handleHeaderPointerDown}
        className="shrink-0 touch-none select-none border-b border-slate-200/90 bg-white px-3 pt-1.5 pb-2 md:touch-auto md:px-4 md:pt-3 md:pb-3 dark:border-slate-800 dark:bg-[#10161e]"
      >
        {/* Mobile Drag-Down / Swipe-Up Handle Pill */}
        {onSetMobileCollapsed && (
          <button
            type="button"
            onClick={() => {
              if (didDragRef.current) return;
              onSetMobileCollapsed(!isMobileCollapsed);
            }}
            aria-label={isMobileCollapsed ? 'Swipe up or tap to expand menu' : 'Drag down or tap for full-screen 3D'}
            className="mx-auto mb-1.5 flex w-16 cursor-grab items-center justify-center py-0.5 active:cursor-grabbing md:hidden"
          >
            <span className="h-1 w-9 rounded-full bg-slate-300 dark:bg-slate-700" />
          </button>
        )}

        {/* Clickable 7-Step Progress Strip */}
        <div className="grid grid-cols-7 gap-1">
          {GUIDED_STEPS.map((s) => {
            const active = s.index === stepIndex;
            const completed = s.index < stepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (didDragRef.current) return;
                  soundEngine.playDropdown(true);
                  onSelectStep(s.index);
                  if (isMobileCollapsed) {
                    onSetMobileCollapsed?.(false);
                  }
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

        {/* Merged Step Number + Section Title Row (Desktop/Tablet md+ only) */}
        <div className="mt-2.5 hidden items-center justify-between gap-2 md:flex">
          <div className="flex min-w-0 items-center gap-2 text-slate-900 dark:text-white">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              {step.icon}
            </span>
            <h2 className="truncate text-[15px] font-bold tracking-tight">
              <span className="font-mono-tech text-[#0f62fe] dark:text-sky-400">
                {stepIndex + 1}/{GUIDED_STEPS.length}
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
              <span>{step.title}</span>
            </h2>
            {step.optional && (
              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Opt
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
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#0f62fe] transition hover:bg-[#0f62fe]/10 dark:text-sky-400 dark:hover:bg-sky-500/15"
              title="Keep smart defaults and jump straight to your Closest Match"
            >
              <Sparkles className="h-3 w-3" />
              <span>Match</span>
            </button>
          )}
        </div>

        {/* Short Step Description (Desktop/Tablet md+ only) */}
        <p className="mt-1 hidden text-[11.5px] leading-snug text-slate-500 md:block dark:text-slate-400">
          {step.subtitle}
        </p>
      </div>

      {/* === SCROLLABLE BREATHABLE HIGH-DENSITY OPTIONS BODY === */}
      <div ref={scrollBodyRef} className="thin-scroll flex-1 space-y-2.5 overflow-y-auto p-2.5 md:space-y-3 md:p-3">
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
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26] dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {sz.label}
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#0f62fe] dark:text-sky-400" />
                        )}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {sz.activeWidthMm.toFixed(0)}×{sz.activeHeightMm.toFixed(0)}mm · {sz.aspectLabel}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                        {sz.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Side Rail Material" rightText={`Scaled for ${activeSize.inches}"`}>
              <div className="grid grid-cols-3 gap-2">
                {FRAMES.map((fr) => {
                  const selected = config.frameId === fr.id;
                  const scaledCost = getScaledFrameBomCost(fr, activeSize);
                  const scaledWeight = getScaledFrameWeightG(fr, activeSize);
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => updateWithSound({ frameId: fr.id }, 'metal')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {fr.shortName}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {formatPrice(scaledCost)}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {scaledWeight}g · {fr.wallMm}mm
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
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {ep.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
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
              <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#131b26]">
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
                <div className="mt-1 flex justify-between font-mono-tech text-[9.5px] text-slate-400">
                  <span>Boxy (4mm)</span>
                  <span>Balanced (9mm)</span>
                  <span>Pebble (13mm)</span>
                </div>
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 2: CAMERAS — CLEAN LABEL-ONLY LAYOUT/FINISH + UNIFORM SWITCH + RICH 2-COL OPTICS */}
        {step.id === 'cameras' && (
          <>
            {cameraFitConflict && (
              <div className="rounded-xl border border-rose-400/70 bg-rose-50 p-2.5 text-[11px] text-rose-900 dark:border-rose-500/45 dark:bg-rose-500/12 dark:text-rose-200">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">{cameraFitConflict.title}</div>
                    <p className="mt-0.5 leading-snug opacity-90">{cameraFitConflict.detail}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'corner-matrix', label: 'Corner Matrix' },
                          { id: 'circular-deco', label: 'Circular' },
                          { id: 'rear-screen', label: 'Rear Screen' },
                        ] as const
                      )
                        .filter((opt) => opt.id !== config.cameraLayout)
                        .map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateWithSound({ cameraLayout: opt.id }, 'optics')}
                            className="rounded-md bg-rose-600 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white transition hover:bg-rose-700 dark:bg-rose-500 dark:text-slate-950"
                          >
                            Switch to {opt.label}
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <SectionGroup label="Camera Island Layout">
              <div className="grid grid-cols-3 gap-1.5">
                {CAMERA_LAYOUTS.map((ly) => {
                  const selected = config.cameraLayout === ly.id;
                  return (
                    <button
                      key={ly.id}
                      type="button"
                      onClick={() => updateWithSound({ cameraLayout: ly.id }, 'optics')}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.08] text-[#0f62fe] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/18 dark:text-sky-300'
                          : 'border-slate-200/90 bg-white text-slate-800 shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26] dark:text-slate-100'
                      }`}
                    >
                      <span>{ly.label}</span>
                      {ly.costUsd && (
                        <span className="font-mono-tech text-[9px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatDelta(ly.costUsd)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2">
                <QuickToggleRow
                  label="Standardize Lens Ring Sizes"
                  sub="Uniform outer CNC bezels while keeping true inner optics"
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
              rightText={config.cameraLayout === 'frameless-rings' ? 'Plateau Only' : undefined}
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
                      className={`rounded-xl border px-2 py-2 text-center text-[11.5px] font-bold transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.08] text-[#0f62fe] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/18 dark:text-sky-300'
                          : 'border-slate-200/90 bg-white text-slate-800 shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26] dark:text-slate-100'
                      }`}
                    >
                      {fin.label}
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup
              label="Main Camera Sensor"
              rightText={`Z ${activeMainCam.zHeightMm}mm`}
            >
              <div className="grid grid-cols-2 gap-2">
                {MAIN_CAMERAS.map((cam) => {
                  const selected = config.mainCameraId === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => updateWithSound({ mainCameraId: cam.id }, 'optics')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {MAIN_CAM_LABELS[cam.id] ?? cam.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(cam.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {cam.sensorSize}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Ultrawide Lens">
              <div className="grid grid-cols-2 gap-2">
                {ULTRAWIDE_CAMERAS.map((uw) => {
                  const selected = config.ultrawideId === uw.id;
                  return (
                    <button
                      key={uw.id}
                      type="button"
                      onClick={() => updateWithSound({ ultrawideId: uw.id }, 'optics')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {UW_CAM_LABELS[uw.id] ?? uw.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatDelta(uw.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {uw.sensorSize === '—' ? 'Saves cavity space' : uw.sensorSize}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Telephoto / Periscope">
              <div className="grid grid-cols-2 gap-2">
                {TELEPHOTO_CAMERAS.map((tele) => {
                  const selected = config.telephotoId === tele.id;
                  return (
                    <button
                      key={tele.id}
                      type="button"
                      onClick={() => updateWithSound({ telephotoId: tele.id }, 'optics')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {TELE_CAM_LABELS[tele.id] ?? tele.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatDelta(tele.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {tele.bomCost === 0
                          ? 'Digital crop'
                          : `${tele.zoomLabel} · ${tele.isPeriscope ? 'Folded' : 'Direct'}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="4th Optional Extra Camera">
              <div className="grid grid-cols-2 gap-2">
                {EXTRA_CAMERAS.map((ex) => {
                  const selected = config.extraCameraId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => updateWithSound({ extraCameraId: ex.id }, 'optics')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {EXTRA_CAM_LABELS[ex.id] ?? ex.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatDelta(ex.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {ex.roleLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Auxiliary Optical Sensors">
              <div className="grid grid-cols-3 gap-2">
                <CompactToggleCard
                  icon={<Radar className="h-3.5 w-3.5 text-indigo-500" />}
                  label="LiDAR"
                  meta={`${formatDelta(CAMERA_AUX_SENSORS.lidar.bomCost)} · Depth`}
                  checked={config.hasLidarScanner}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLidarScanner: checked });
                  }}
                />
                <CompactToggleCard
                  icon={<Crosshair className="h-3.5 w-3.5 text-rose-500" />}
                  label="Laser AF"
                  meta={`${formatDelta(CAMERA_AUX_SENSORS.laserAf.bomCost)} · IR Focus`}
                  checked={config.hasLaserAutofocus}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLaserAutofocus: checked });
                  }}
                />
                <CompactToggleCard
                  icon={<Thermometer className="h-3.5 w-3.5 text-amber-500" />}
                  label="IR Temp"
                  meta={`${formatDelta(CAMERA_AUX_SENSORS.tempSensor.bomCost)} · Sensor`}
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

        {/* STEP 3: CHIPSET — BREATHABLE 2-COL SILICON, RAM & COOLING */}
        {step.id === 'chipset' && (
          <>
            <SectionGroup label="System-on-Chip (SoC)">
              <div className="grid grid-cols-2 gap-2">
                {SOCS.map((soc) => {
                  const selected = config.socId === soc.id;
                  const chipStyle = SOC_VISUAL_STYLES[soc.id] ?? SOC_VISUAL_STYLES['sd-7pg3'];
                  return (
                    <button
                      key={soc.id}
                      type="button"
                      onClick={() => updateWithSound({ socId: soc.id }, 'silicon')}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div
                        className="relative flex h-9 w-9 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-white/30 shadow-xs"
                        style={{
                          background: chipStyle.cssGradient,
                          boxShadow: selected ? `0 2px 10px ${chipStyle.glowHex}55` : undefined,
                        }}
                      >
                        <div className="pointer-events-none absolute inset-[1.5px] rounded-[6px] bg-slate-950/35" />
                        <span className="relative z-10 font-mono-tech text-[6px] font-bold tracking-wider text-white/85">
                          {chipStyle.badgeTop}
                        </span>
                        <span className="relative z-10 text-[9.5px] font-extrabold leading-none text-white">
                          {chipStyle.badgeMain}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                            {SOC_SHORT[soc.id] ?? soc.name}
                          </span>
                          <span className="shrink-0 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                            {formatPrice(soc.bomCost)}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {soc.processNm} · {soc.perfScore}pt · {soc.tdpW}W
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
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {mem.label}
                        </span>
                        <span className="font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(mem.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {mem.spec}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup
              label="Thermal Cooling"
              rightText={`${computed.thermalHeadroomPct}% (${activeCooling.coolingCapacityW}W / ${activeSoc.tdpW}W)`}
              rightTone={thermalTone}
            >
              <div className="grid grid-cols-2 gap-2">
                {COOLING_OPTIONS.map((cool) => {
                  const selected = config.coolingId === cool.id;
                  return (
                    <button
                      key={cool.id}
                      type="button"
                      onClick={() => updateWithSound({ coolingId: cool.id }, 'metal')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {cool.shortName}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(cool.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {cool.coolingCapacityW}W · +{cool.thicknessMm}mm
                      </div>
                    </button>
                  );
                })}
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
              <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-[#131b26]">
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="font-mono-tech text-lg font-extrabold text-[#0f62fe] dark:text-sky-400">
                    {config.targetBatteryMah.toLocaleString()} mAh
                  </span>
                  <span className="font-mono-tech text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    ~{computed.estimatedSotHours}h SoT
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
                <div className="mt-1.5 flex justify-between font-mono-tech text-[9.5px] text-slate-400">
                  <span>{computed.batteryEnergyWh} Wh</span>
                  <span>Cell Depth: {computed.batteryThicknessMm} mm</span>
                </div>
              </div>
            </SectionGroup>

            <SectionGroup label="Battery Chemistry">
              <div className="grid grid-cols-3 gap-2">
                {BATTERY_CHEMISTRIES.map((chem) => {
                  const selected = config.batteryChemistryId === chem.id;
                  return (
                    <button
                      key={chem.id}
                      type="button"
                      onClick={() => updateWithSound({ batteryChemistryId: chem.id }, 'battery')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="truncate text-[11px] font-bold text-slate-900 dark:text-white">
                        {chem.shortName}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {chem.energyDensityWhL} Wh/L
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        Up to {chem.maxChargeW}W
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Wireless Charging & Magnets">
              <div className="grid grid-cols-3 gap-2">
                {WIRELESS_CHARGING.map((wOpt) => {
                  const selected = config.wirelessChargingId === wOpt.id;
                  return (
                    <button
                      key={wOpt.id}
                      type="button"
                      onClick={() => updateWithSound({ wirelessChargingId: wOpt.id }, 'battery')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {wOpt.watts === 0 ? 'Wired Only' : `${wOpt.watts}W Qi`}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {formatDelta(wOpt.bomCost)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2">
                <QuickToggleRow
                  icon={<Magnet className="h-3.5 w-3.5 text-sky-500" />}
                  label={`MagSafe / Qi2 Magnet Ring (${formatDelta(MAGSAFE_RING_SPEC.bomCost)})`}
                  sub={`N52 ring · +${MAGSAFE_RING_SPEC.thicknessMm}mm · +${MAGSAFE_RING_SPEC.weightG}g`}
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

        {/* STEP 5: DISPLAY, SCREEN & UNLOCK (COMPACT LIKE SIZE!) */}
        {step.id === 'display' && (
          <>
            <SectionGroup
              label="Display Panel Technology"
              rightText={`${activePanel.type} · ${activePanel.brightnessNits} nit`}
            >
              <div className="grid grid-cols-2 gap-1.5">
                {DISPLAY_PANELS.map((panel) => {
                  const selected = config.displayPanelId === panel.id;
                  return (
                    <button
                      key={panel.id}
                      type="button"
                      onClick={() => updateWithSound({ displayPanelId: panel.id }, 'glass')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {panel.shortName}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(panel.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {panel.refreshRate} · {panel.brightnessNits} nit · {panel.bezelSideMm}mm bezel
                      </div>
                      <div className="truncate font-mono-tech text-[9px] text-slate-400 dark:text-slate-500">
                        {panel.stackMm}mm stack · {panel.weightG}g · {panel.powerW}W
                      </div>
                      <div className="mt-0.5 truncate text-[9.5px] text-slate-500 dark:text-slate-400">
                        {PANEL_HIGHLIGHTS[panel.id] ?? panel.notes}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Front Camera Cutout">
              <div className="grid grid-cols-3 gap-1.5">
                {CUTOUT_OPTIONS.map((c) => {
                  const selected = config.frontCameraCutout === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateWithSound({ frontCameraCutout: c.id }, 'glass')}
                      className={`rounded-xl border px-2 py-1.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="truncate text-[11px] font-bold text-slate-900 dark:text-white">
                        {c.label}
                      </div>
                      <div className="truncate font-mono-tech text-[9px] text-slate-500 dark:text-slate-400">
                        {formatDelta(c.costUsd)} · {c.suffix}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup
              label="Biometric Unlock"
              rightText={
                hasFaceId && config.hasUltrasonicFp
                  ? 'Face ID + FP'
                  : hasFaceId
                    ? '3D Face ID'
                    : config.hasUltrasonicFp
                      ? 'Ultrasonic FP'
                      : 'PIN Only'
              }
              rightTone={missingBiometricUnlock ? 'warn' : undefined}
            >
              <div className="grid grid-cols-2 gap-1.5">
                <CompactToggleCard
                  icon={<ScanFace className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
                  label="3D Face ID"
                  meta={`${formatDelta(FACE_ID_BOM_COST)} · Dynamic Pill`}
                  checked={hasFaceId}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('glass');
                    onUpdateConfig({
                      frontCameraCutout: checked ? 'dynamic-pill' : 'punch-hole',
                    });
                  }}
                />
                <CompactToggleCard
                  icon={<Fingerprint className="h-3.5 w-3.5 text-cyan-500" />}
                  label="Ultrasonic FP"
                  meta={activePanel.type === 'LCD' ? 'OLED only' : `${formatDelta(11)} · Under-glass`}
                  checked={config.hasUltrasonicFp}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasUltrasonicFp: checked });
                  }}
                />
              </div>

              {missingBiometricUnlock && (
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-amber-400/70 bg-amber-50 px-2.5 py-1.5 text-[10.5px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/12 dark:text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>No biometric unlock active — PIN/passcode only.</span>
                </div>
              )}
            </SectionGroup>

            <SectionGroup label="Lock Screen Wallpaper">
              <div className="grid grid-cols-3 gap-1.5">
                {WALLPAPERS.map((wp) => {
                  const selected = config.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => updateWithSound({ wallpaperId: wp.id }, 'glass')}
                      className={`flex items-center gap-1.5 rounded-xl border p-1.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-md border border-black/15"
                        style={{ background: wp.previewGradient }}
                      />
                      <span className="truncate text-[10.5px] font-semibold text-slate-800 dark:text-slate-100">
                        {wp.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>
          </>
        )}

        {/* STEP 6: REAR FINISH, COLORWAY & GLYPHS */}
        {step.id === 'materials' && (
          <>
            <SectionGroup
              label="Rear Back Panel Material"
              rightText={`${activeBackMat.thicknessMm}mm · ${activeBackMat.weightG}g`}
            >
              <div className="grid grid-cols-2 gap-2">
                {BACK_MATERIALS.map((bm) => {
                  const selected = config.backMaterialId === bm.id;
                  return (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => updateWithSound({ backMaterialId: bm.id }, 'glass')}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {bm.shortName}
                        </span>
                        <span className="font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(bm.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {bm.weightG}g · {bm.thicknessMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Colorway & 2-Tone Finishes">
              <div className="grid grid-cols-3 gap-1.5">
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
                      className={`flex items-center gap-1.5 rounded-xl border p-1.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border-[3px]"
                        style={{ backgroundColor: cw.backHex, borderColor: cw.frameHex }}
                      />
                      <span className="truncate text-[10px] font-semibold text-slate-800 dark:text-slate-100">
                        {cw.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              <StudioFinishPicker
                currentBackHex={currentBackHex}
                currentFrameHex={currentFrameHex}
                hasCustomColor={hasCustomColor}
                onChangeBackHex={(hex) => onUpdateConfig({ customBackHex: hex })}
                onChangeFrameHex={(hex) => onUpdateConfig({ customFrameHex: hex })}
                onResetCustom={() =>
                  onUpdateConfig({ customBackHex: null, customFrameHex: null })
                }
              />
            </SectionGroup>

            <SectionGroup label="Rear Glyph LED Interface">
              <div className="grid grid-cols-2 gap-2">
                {GLYPH_STYLES.map((gs) => {
                  const selected = config.glyphStyle === gs.id;
                  return (
                    <button
                      key={gs.id}
                      type="button"
                      onClick={() =>
                        updateWithSound({ glyphStyle: gs.id as GlyphStyleId }, 'glyph')
                      }
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {gs.name}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatDelta(gs.bomCost)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {config.glyphStyle !== 'none' && (
                <div className="mt-2 space-y-2 rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#131b26]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] font-semibold uppercase text-slate-500">
                      LED Color
                    </span>
                    <div className="flex items-center gap-1.5">
                      {GLYPH_COLORS.map((gc) => {
                        const active =
                          config.glyphColorHex.toLowerCase() === gc.hex.toLowerCase();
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
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="font-mono-tech text-[9.5px] text-slate-500">
                      Glow {Math.round(config.glyphBrightness * 100)}%
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1.0}
                      step={0.05}
                      value={config.glyphBrightness}
                      onChange={(e) => {
                        soundEngine.playSliderTick();
                        onUpdateConfig({ glyphBrightness: parseFloat(e.target.value) });
                      }}
                      className="tech-slider w-32"
                    />
                  </div>
                </div>
              )}
            </SectionGroup>
          </>
        )}

        {/* STEP 7: HAPTICS, AUDIO & I/O */}
        {step.id === 'extras' && (
          <>
            <SectionGroup label="Haptics Motor">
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
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {hap.id === 'z-axis' ? 'Z-Axis Coin' : 'X-Axis Flagship'}
                        </span>
                        <span className="font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          {formatPrice(hap.bomCost)}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {hap.weightG}g · {hap.thicknessMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Speakers & USB-C">
              <div className="grid grid-cols-3 gap-2">
                {SPEAKER_OPTIONS.map((spk) => {
                  const selected = config.speakerId === spk.id;
                  return (
                    <button
                      key={spk.id}
                      type="button"
                      onClick={() => updateWithSound({ speakerId: spk.id }, 'io')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {spk.id === 'mono' ? 'Mono' : spk.id === 'hybrid-stereo' ? 'Stereo' : 'Dual Front'}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {formatPrice(spk.bomCost)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                {USB_OPTIONS.map((usb) => {
                  const selected = config.usbId === usb.id;
                  return (
                    <button
                      key={usb.id}
                      type="button"
                      onClick={() => updateWithSound({ usbId: usb.id }, 'io')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900 dark:text-white">
                        <Zap className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
                        {usb.speedLabel}
                      </span>
                      <span className="font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {formatPrice(usb.bomCost)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Enthusiast Ports & Comms">
              <div className="grid grid-cols-3 gap-2">
                <CompactToggleCard
                  icon={<Headphones className="h-3.5 w-3.5 text-rose-500" />}
                  label="3.5mm"
                  meta={`${formatDelta(4)} · Hi-Fi`}
                  checked={config.hasHeadphoneJack}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasHeadphoneJack: checked });
                  }}
                />
                <CompactToggleCard
                  icon={<HardDrive className="h-3.5 w-3.5 text-violet-500" />}
                  label="microSD"
                  meta={`${formatDelta(4)} · Up to 2TB`}
                  checked={config.hasMicroSd}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasMicroSd: checked });
                  }}
                />
                <CompactToggleCard
                  icon={<Radio className="h-3.5 w-3.5 text-emerald-500" />}
                  label="Sat SOS"
                  meta={`${formatDelta(14)} · Off-grid`}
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

        {/* === INLINE MOBILE STEP NAVIGATION AT BOTTOM OF EACH MENU (frees sticky space on 60:40 split!) === */}
        <div className="mt-4 border-t border-slate-200/85 pt-3 pb-1 md:hidden dark:border-slate-800">
          {isLastCoreStep ? (
            <div className="space-y-1.5">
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
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-[#0f62fe]/40 hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0f62fe] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950"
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
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f62fe] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950"
                >
                  <span>Next: {nextStep?.shortLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* === STICKY STEP NAVIGATION FOOTER (Desktop / Tablet md+ only) === */}
      <div className="hidden border-t border-slate-200/90 bg-white p-3 md:block dark:border-slate-800 dark:bg-[#10161e]">
        {isLastCoreStep ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playModeSwitch();
                onFinishBuild();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f62fe] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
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
                className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-[#0f62fe]/40 hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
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
              className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0f62fe] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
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
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f62fe] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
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
  rightTone?: 'default' | 'good' | 'warn' | 'bad';
  children: React.ReactNode;
}> = ({ label, rightText, rightTone = 'default', children }) => {
  const toneClass =
    rightTone === 'good'
      ? 'text-emerald-600 dark:text-emerald-400'
      : rightTone === 'warn'
        ? 'text-amber-600 dark:text-amber-400'
        : rightTone === 'bad'
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-[#0f62fe] dark:text-sky-400';

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {rightText && (
          <span className={`font-mono-tech text-[10px] font-semibold ${toneClass}`}>
            {rightText}
          </span>
        )}
      </div>
      {children}
    </div>
  );
};

const CompactToggleCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  meta: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ icon, label, meta, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`flex flex-col rounded-xl border p-2.5 text-left transition ${
      checked
        ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
        : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
    }`}
  >
    <div className="flex items-center justify-between gap-1">
      {icon}
      <span
        className={`h-2 w-2 rounded-full transition-colors ${
          checked ? 'bg-[#0f62fe] dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      />
    </div>
    <div className="mt-1 truncate text-[11px] font-bold text-slate-900 dark:text-white">
      {label}
    </div>
    <div className="truncate font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
      {meta}
    </div>
  </button>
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
    className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
      checked
        ? 'border-[#0f62fe]/50 bg-[#0f62fe]/[0.06] dark:border-sky-400/45 dark:bg-sky-500/12'
        : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#131b26]'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-900 dark:text-white">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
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
