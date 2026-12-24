import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Camera,
  Check,
  ChevronDown,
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
  Wrench,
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
  ConfigTab,
  EdgeProfile,
  FrontCameraCutout,
  GlyphStyleId,
  PhoneConfig,
} from '../types';
import { ComponentSoundKind, soundEngine } from '../utils/soundEngine';

interface ConfiguratorPanelProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  activeTab: ConfigTab;
  onTabChange: (tab: ConfigTab) => void;
  onUpdateConfig: (patch: Partial<PhoneConfig>) => void;
  onApplyPreset: (presetId: string) => void;
}

const SANDBOX_TABS: {
  id: ConfigTab;
  shortLabel: string;
  title: string;
  icon: React.ReactNode;
}[] = [
  { id: 'size', shortLabel: 'Size', title: 'Size, Shape & Rails', icon: <Ruler className="h-3.5 w-3.5" /> },
  { id: 'cameras', shortLabel: 'Cameras', title: 'Camera Optics & Layout', icon: <Camera className="h-3.5 w-3.5" /> },
  { id: 'chipset', shortLabel: 'Chipset', title: 'Silicon, Memory & Cooling', icon: <Cpu className="h-3.5 w-3.5" /> },
  { id: 'battery', shortLabel: 'Battery', title: 'Battery & Wireless Power', icon: <BatteryCharging className="h-3.5 w-3.5" /> },
  { id: 'display', shortLabel: 'Screen', title: 'Screen, Cutout & Unlock', icon: <Monitor className="h-3.5 w-3.5" /> },
  { id: 'materials', shortLabel: 'Style', title: 'Rear Finish, Color & Glyphs', icon: <Palette className="h-3.5 w-3.5" /> },
  { id: 'extras', shortLabel: 'Extras', title: 'Niche Hardware & I/O', icon: <Sliders className="h-3.5 w-3.5" /> },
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

export const PRESET_BUILDS: {
  id: string;
  label: string;
  summary: string;
  config: PhoneConfig;
}[] = [
  {
    id: 'transparent-glyph',
    label: 'Transparent Glyph Edition',
    summary: '6.3" M15 · Smoked Glass · Cyan Glyph · Uniform Rings',
    config: {
      displaySizeId: '6.3',
      displayPanelId: 'ltpo-m15-micro',
      cornerRadiusMm: 10.0,
      edgeProfile: 'flat',
      frontCameraCutout: 'punch-hole',
      frameId: 'titanium-g5',
      backMaterialId: 'transparent-glass',
      colorwayId: 'obsidian',
      wallpaperId: 'aurora-mesh',
      customBackHex: null,
      customFrameHex: null,
      socId: 'sd-8-elite',
      memoryId: '16-512',
      coolingId: 'vc-med',
      cameraLayout: 'vertical-pill',
      cameraIslandFinish: 'all-glass',
      uniformLensRings: true,
      mainCameraId: 'lyt700',
      ultrawideId: 'uw-48mp',
      telephotoId: 'tele-5x-peri',
      extraCameraId: 'extra-none',
      hasLidarScanner: true,
      hasLaserAutofocus: true,
      hasTempSensor: true,
      glyphStyle: 'nothing-matrix',
      glyphColorHex: '#38bdf8',
      glyphBrightness: 0.95,
      batteryChemistryId: 'silicon-carbon',
      targetBatteryMah: 5200,
      wirelessChargingId: 'qi-15w',
      hasMagSafe: true,
      hapticsId: 'x-axis-flagship',
      speakerId: 'hybrid-stereo',
      usbId: 'usb-32',
      hasHeadphoneJack: false,
      hasMicroSd: false,
      hasUltrasonicFp: true,
      hasSatelliteSos: false,
    },
  },
  {
    id: 'camera-ultra',
    label: 'Ultra Quad-Cam Monster',
    summary: '6.9" M15 · 1" LYT-900 · 3x + 200MP Periscope · Cryo VC',
    config: {
      displaySizeId: '6.9',
      displayPanelId: 'ltpo-m15-micro',
      cornerRadiusMm: 5.5,
      edgeProfile: 'flat',
      frontCameraCutout: 'punch-hole',
      frameId: 'stainless-steel',
      backMaterialId: 'eco-leather',
      colorwayId: 'obsidian',
      wallpaperId: 'obsidian-rings',
      customBackHex: null,
      customFrameHex: '#b4afa5',
      socId: 'sd-8-elite',
      memoryId: '16-512',
      coolingId: 'vc-cryo',
      cameraLayout: 'circular-deco',
      cameraIslandFinish: 'all-glass',
      uniformLensRings: false,
      mainCameraId: 'lyt900-1in',
      ultrawideId: 'uw-imx858',
      telephotoId: 'tele-200mp-peri',
      extraCameraId: 'extra-3x-tele',
      hasLidarScanner: true,
      hasLaserAutofocus: true,
      hasTempSensor: false,
      glyphStyle: 'none',
      glyphColorHex: '#f0f9ff',
      glyphBrightness: 0.9,
      batteryChemistryId: 'silicon-carbon',
      targetBatteryMah: 5800,
      wirelessChargingId: 'qi-25w',
      hasMagSafe: false,
      hapticsId: 'x-axis-flagship',
      speakerId: 'hybrid-stereo',
      usbId: 'usb-32',
      hasHeadphoneJack: false,
      hasMicroSd: false,
      hasUltrasonicFp: true,
      hasSatelliteSos: true,
    },
  },
  {
    id: 'pocket-enthusiast',
    label: '5.8" Pocket Enthusiast',
    summary: '5.8" · Aramid · 3.5mm Jack · microSDXC',
    config: {
      displaySizeId: '5.8',
      displayPanelId: 'ltpo-m13',
      cornerRadiusMm: 10.5,
      edgeProfile: 'contoured',
      frontCameraCutout: 'punch-hole',
      frameId: 'aluminum',
      backMaterialId: 'aramid-fiber',
      colorwayId: 'alpine-green',
      wallpaperId: 'botanical-glass',
      customBackHex: null,
      customFrameHex: null,
      socId: 'sd-7pg3',
      memoryId: '12-256',
      coolingId: 'copper-pipe',
      cameraLayout: 'vertical-pill',
      cameraIslandFinish: 'match-back',
      uniformLensRings: true,
      mainCameraId: 'imx882',
      ultrawideId: 'uw-12mp',
      telephotoId: 'tele-none',
      extraCameraId: 'extra-none',
      hasLidarScanner: false,
      hasLaserAutofocus: false,
      hasTempSensor: false,
      glyphStyle: 'none',
      glyphColorHex: '#f0f9ff',
      glyphBrightness: 0.9,
      batteryChemistryId: 'silicon-carbon',
      targetBatteryMah: 4700,
      wirelessChargingId: 'wireless-none',
      hasMagSafe: false,
      hapticsId: 'x-axis-flagship',
      speakerId: 'hybrid-stereo',
      usbId: 'usb-32',
      hasHeadphoneJack: true,
      hasMicroSd: true,
      hasUltrasonicFp: true,
      hasSatelliteSos: false,
    },
  },
  {
    id: 'razor-air',
    label: 'Razor-Thin Ultra-Slim Air',
    summary: '6.7" M15 · Titanium · Stacked PCB · Full Visor',
    config: {
      displaySizeId: '6.7',
      displayPanelId: 'ltpo-m15-micro',
      cornerRadiusMm: 11.5,
      edgeProfile: 'contoured',
      frontCameraCutout: 'dynamic-pill',
      frameId: 'titanium-g5',
      backMaterialId: 'matte-glass',
      colorwayId: 'ceramic-white',
      wallpaperId: 'aurora-mesh',
      customBackHex: null,
      customFrameHex: null,
      socId: 'a18-class',
      memoryId: '12-256',
      coolingId: 'cooling-none',
      cameraLayout: 'full-visor',
      cameraIslandFinish: 'all-glass',
      uniformLensRings: false,
      mainCameraId: 'lyt700',
      ultrawideId: 'uw-none',
      telephotoId: 'tele-none',
      extraCameraId: 'extra-none',
      hasLidarScanner: false,
      hasLaserAutofocus: false,
      hasTempSensor: true,
      glyphStyle: 'none',
      glyphColorHex: '#f0f9ff',
      glyphBrightness: 0.9,
      batteryChemistryId: 'silicon-carbon',
      targetBatteryMah: 4300,
      wirelessChargingId: 'qi-15w',
      hasMagSafe: false,
      hapticsId: 'z-axis',
      speakerId: 'mono',
      usbId: 'usb-2',
      hasHeadphoneJack: false,
      hasMicroSd: false,
      hasUltrasonicFp: false,
      hasSatelliteSos: false,
    },
  },
  {
    id: 'value-killer',
    label: '$440 Flagship Killer',
    summary: '6.55" · SD 7+ Gen 3 · 5500 mAh · 2MP Macro',
    config: {
      displaySizeId: '6.55',
      displayPanelId: 'oled-120',
      cornerRadiusMm: 8.5,
      edgeProfile: 'flat',
      frontCameraCutout: 'punch-hole',
      frameId: 'aluminum',
      backMaterialId: 'poly-back',
      colorwayId: 'cobalt',
      wallpaperId: 'solar-horizon',
      customBackHex: null,
      customFrameHex: null,
      socId: 'sd-7pg3',
      memoryId: '8-128',
      coolingId: 'copper-pipe',
      cameraLayout: 'frameless-rings',
      cameraIslandFinish: 'match-back',
      uniformLensRings: false,
      mainCameraId: 'lyt700',
      ultrawideId: 'uw-12mp',
      telephotoId: 'tele-none',
      extraCameraId: 'extra-2mp-macro',
      hasLidarScanner: false,
      hasLaserAutofocus: false,
      hasTempSensor: false,
      glyphStyle: 'none',
      glyphColorHex: '#f0f9ff',
      glyphBrightness: 0.9,
      batteryChemistryId: 'lipo-dual',
      targetBatteryMah: 5500,
      wirelessChargingId: 'wireless-none',
      hasMagSafe: false,
      hapticsId: 'z-axis',
      speakerId: 'hybrid-stereo',
      usbId: 'usb-2',
      hasHeadphoneJack: true,
      hasMicroSd: true,
      hasUltrasonicFp: true,
      hasSatelliteSos: false,
    },
  },
];

export const ConfiguratorPanel: React.FC<ConfiguratorPanelProps> = ({
  config,
  computed,
  activeTab,
  onTabChange,
  onUpdateConfig,
  onApplyPreset,
}) => {
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const presetRef = useRef<HTMLDivElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  useEffect(() => {
    if (!presetMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (presetRef.current && !presetRef.current.contains(e.target as Node)) {
        setPresetMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresetMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [presetMenuOpen]);

  const updateWithSound = (patch: Partial<PhoneConfig>, soundKind: ComponentSoundKind) => {
    soundEngine.playComponentSwap(soundKind);
    onUpdateConfig(patch);
  };

  const currentTabMeta = SANDBOX_TABS.find((t) => t.id === activeTab) ?? SANDBOX_TABS[0];
  const activeSoc = findById(SOCS, config.socId);
  const activeCooling = findById(COOLING_OPTIONS, config.coolingId);
  const activePanel = findById(DISPLAY_PANELS, config.displayPanelId);
  const activeColorway = findById(COLORWAYS, config.colorwayId);
  const hasCustomColor = Boolean(config.customBackHex || config.customFrameHex);
  const currentBackHex = config.customBackHex ?? activeColorway.backHex;
  const currentFrameHex = config.customFrameHex ?? activeColorway.frameHex;
  const hasFaceId = config.frontCameraCutout === 'dynamic-pill';
  const missingBiometricUnlock = !hasFaceId && !config.hasUltrasonicFp;

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200/90 bg-white/96 dark:border-slate-800 dark:bg-[#10161e]">
      {/* === HEADER + BLUEPRINTS MENU + UNIFIED 7-TAB SELECTOR === */}
      <div className="border-b border-slate-200/90 px-3.5 pt-2.5 pb-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Sandbox Components
            </span>
          </div>

          {/* Starter Blueprints Dropdown */}
          <div ref={presetRef} className="relative">
            <button
              type="button"
              onClick={() => {
                soundEngine.playDropdown(!presetMenuOpen);
                setPresetMenuOpen((v) => !v);
              }}
              aria-expanded={presetMenuOpen}
              className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono-tech text-[10px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Wrench className="h-3 w-3" />
              <span>Blueprints</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-150 ${
                  presetMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {presetMenuOpen && (
              <div className="absolute top-full right-0 z-40 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white/98 p-1.5 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#131b26]/98">
                <div className="px-2 py-1 font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  Load Reference Build
                </div>
                {PRESET_BUILDS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onApplyPreset(p.id);
                      setPresetMenuOpen(false);
                    }}
                    className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/80"
                  >
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {p.label}
                    </span>
                    <span className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                      {p.summary}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Unified 7-Category Selectable Header Strip (Matches Guided Build!) */}
        <div className="mt-2.5 grid grid-cols-7 gap-1">
          {SANDBOX_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                title={t.title}
                className="group flex flex-col items-center gap-1 text-center"
              >
                <div
                  className={`h-1.5 w-full rounded-full transition-all ${
                    active
                      ? 'bg-[#0f62fe] dark:bg-sky-400'
                      : 'bg-slate-200 group-hover:bg-slate-300 dark:bg-slate-800 dark:group-hover:bg-slate-600'
                  }`}
                />
                <span
                  className={`font-mono-tech text-[9px] leading-none transition-colors ${
                    active
                      ? 'font-bold text-[#0f62fe] dark:text-sky-400'
                      : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                  }`}
                >
                  {t.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Category Heading */}
        <div className="mt-2.5 flex items-center gap-2 text-slate-900 dark:text-white">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
            {currentTabMeta.icon}
          </span>
          <h2 className="text-sm font-bold tracking-tight">{currentTabMeta.title}</h2>
        </div>
      </div>

      {/* === SCROLLABLE COMPACT VISUAL OPTIONS BODY === */}
      <div ref={scrollBodyRef} className="thin-scroll flex-1 space-y-4 overflow-y-auto p-3.5">
        {/* 1. SIZE, SHAPE & RAILS */}
        {activeTab === 'size' && (
          <>
            <SectionGroup label="Display Diagonal & Footprint">
              <div className="grid grid-cols-2 gap-1.5">
                {DISPLAY_SIZES.map((sz) => {
                  const selected = config.displaySizeId === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updateWithSound({ displaySizeId: sz.id }, 'metal')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50'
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
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {sz.activeWidthMm.toFixed(0)}×{sz.activeHeightMm.toFixed(0)}mm · {sz.aspectLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Side Rail Material">
              <div className="grid grid-cols-3 gap-1.5">
                {FRAMES.map((fr) => {
                  const selected = config.frameId === fr.id;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => updateWithSound({ frameId: fr.id }, 'metal')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {fr.shortName}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] font-semibold text-[#0f62fe] dark:text-sky-400">
                        ${fr.bomCost}
                      </div>
                      <div className="font-mono-tech text-[9px] text-slate-500 dark:text-slate-400">
                        {fr.weightG}g · {fr.wallMm}mm
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Side Rail Profile">
              <div className="grid grid-cols-3 gap-1.5">
                {EDGE_PROFILES.map((ep) => {
                  const selected = config.edgeProfile === ep.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => updateWithSound({ edgeProfile: ep.id }, 'metal')}
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                        {ep.label}
                      </div>
                      <div className="mt-0.5 text-[9.5px] text-slate-500 dark:text-slate-400">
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
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
                <input
                  type="range"
                  min={3}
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
                  <span>Boxy (3mm)</span>
                  <span>Balanced (9mm)</span>
                  <span>Pebble (13mm)</span>
                </div>
              </div>
            </SectionGroup>
          </>
        )}

        {/* 2. CAMERAS (LAYOUT AT TOP + 4TH OPTIONAL EXTRA CAMERA!) */}
        {activeTab === 'cameras' && (
          <>
            <SectionGroup label="Camera Island Layout">
              <div className="grid grid-cols-2 gap-1.5">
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
                  sub="Uniform outer CNC bezels — keeps real inner optics"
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
                      className={`w-full rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {cam.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${cam.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {cam.sensorSize} · Z {cam.zHeightMm}mm · {cam.weightG}g
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Ultrawide Lens">
              <div className="space-y-1.5">
                {ULTRAWIDE_CAMERAS.map((uw) => {
                  const selected = config.ultrawideId === uw.id;
                  return (
                    <button
                      key={uw.id}
                      type="button"
                      onClick={() => updateWithSound({ ultrawideId: uw.id }, 'optics')}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {uw.name}
                        </div>
                        <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {uw.sensorSize}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {uw.bomCost === 0 ? '$0' : `+$${uw.bomCost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Telephoto / Periscope">
              <div className="space-y-1.5">
                {TELEPHOTO_CAMERAS.map((tele) => {
                  const selected = config.telephotoId === tele.id;
                  return (
                    <button
                      key={tele.id}
                      type="button"
                      onClick={() => updateWithSound({ telephotoId: tele.id }, 'optics')}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {tele.name}
                        </div>
                        <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {tele.zoomLabel}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                        {tele.bomCost === 0 ? '$0' : `+$${tele.bomCost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="4th Optional Extra Camera" rightText="Macro / Depth / Zoom">
              <div className="space-y-1.5">
                {EXTRA_CAMERAS.map((ex) => {
                  const selected = config.extraCameraId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => updateWithSound({ extraCameraId: ex.id }, 'optics')}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {ex.name}
                        </div>
                        <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {ex.roleLabel}
                          {ex.score === 0 && ex.bomCost > 0
                            ? ' · +0 Optics'
                            : ex.score > 0
                              ? ` · +${ex.score} Optics`
                              : ''}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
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
                  sub="Direct Time-of-Flight depth map & AR lock"
                  checked={config.hasLidarScanner}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLidarScanner: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<Crosshair className="h-3.5 w-3.5 text-rose-500" />}
                  label={`${CAMERA_AUX_SENSORS.laserAf.name} (+$${CAMERA_AUX_SENSORS.laserAf.bomCost})`}
                  sub="Dual-aperture IR low-light focus lock"
                  checked={config.hasLaserAutofocus}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('optics');
                    onUpdateConfig({ hasLaserAutofocus: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<Thermometer className="h-3.5 w-3.5 text-amber-500" />}
                  label={`${CAMERA_AUX_SENSORS.tempSensor.name} (+$${CAMERA_AUX_SENSORS.tempSensor.bomCost})`}
                  sub="Non-contact thermopile IR temperature array"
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

        {/* 3. CHIPSET, MEMORY & COOLING */}
        {activeTab === 'chipset' && (
          <>
            <SectionGroup label="System-on-Chip (SoC)">
              <div className="space-y-1.5">
                {SOCS.map((soc) => {
                  const selected = config.socId === soc.id;
                  const chipStyle = SOC_VISUAL_STYLES[soc.id] ?? SOC_VISUAL_STYLES['sd-7pg3'];
                  return (
                    <button
                      key={soc.id}
                      type="button"
                      onClick={() => updateWithSound({ socId: soc.id }, 'silicon')}
                      className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div
                        className="relative flex h-9 w-9 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-white/30 shadow-xs"
                        style={{ background: chipStyle.cssGradient }}
                      >
                        <div className="pointer-events-none absolute inset-[1.5px] rounded-[6px] bg-slate-950/35" />
                        <span className="relative z-10 font-mono-tech text-[6.5px] font-bold text-white/85">
                          {chipStyle.badgeTop}
                        </span>
                        <span className="relative z-10 text-[10px] font-extrabold leading-none text-white">
                          {chipStyle.badgeMain}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {soc.name}
                          </span>
                          <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                            ${soc.bomCost}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {soc.processNm} · Score {soc.perfScore} · {soc.tdpW}W
                          {soc.stackedPcb ? ' · Stacked' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="RAM & Storage">
              <div className="grid grid-cols-2 gap-1.5">
                {MEMORY_OPTIONS.map((mem) => {
                  const selected = config.memoryId === mem.id;
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => updateWithSound({ memoryId: mem.id }, 'silicon')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {mem.label}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${mem.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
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
                  return (
                    <button
                      key={cool.id}
                      type="button"
                      onClick={() => updateWithSound({ coolingId: cool.id }, 'metal')}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {cool.shortName}
                        </div>
                        <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                          {cool.coolingCapacityW}W · +{cool.thicknessMm}mm
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                        ${cool.bomCost}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                {activeCooling.coolingCapacityW}W cooling vs {activeSoc.tdpW}W SoC TDP
              </div>
            </SectionGroup>
          </>
        )}

        {/* 4. BATTERY & POWER */}
        {activeTab === 'battery' && (
          <>
            <SectionGroup
              label="Target Battery Capacity"
              rightText={`${config.targetBatteryMah.toLocaleString()} mAh`}
            >
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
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
                        <span className="font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {chem.energyDensityWhL} Wh/L
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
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
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {wOpt.watts === 0 ? 'Wired' : `${wOpt.watts}W Qi`}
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

        {/* 5. SCREEN, CUTOUT & UNLOCK */}
        {activeTab === 'display' && (
          <>
            <SectionGroup label="Display Panel Technology">
              <div className="space-y-1.5">
                {DISPLAY_PANELS.map((panel) => {
                  const selected = config.displayPanelId === panel.id;
                  return (
                    <button
                      key={panel.id}
                      type="button"
                      onClick={() => updateWithSound({ displayPanelId: panel.id }, 'glass')}
                      className={`w-full rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {panel.shortName}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[10.5px] font-bold text-[#0f62fe] dark:text-sky-400">
                          ${panel.bomCost}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        {panel.refreshRate} · {panel.brightnessNits} nits · {panel.bezelSideMm}mm bezel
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
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {c.label}
                      </div>
                      <div className="mt-0.5 text-[9.5px] text-slate-500 dark:text-slate-400">
                        {c.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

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
                      ? 'Active via Dynamic Pill IR sensor array'
                      : 'Switches cutout to Dynamic Pill for Face ID'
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
                  label="Ultrasonic Fingerprint (+$11)"
                  sub={
                    activePanel.type === 'LCD'
                      ? 'Incompatible with IPS LCD — switch to OLED'
                      : 'Fast 3D biometric unlock under OLED glass'
                  }
                  checked={config.hasUltrasonicFp}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasUltrasonicFp: checked });
                  }}
                />

                {missingBiometricUnlock && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/70 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/12 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <div className="font-bold">No Biometric Unlock Selected</div>
                      <p className="mt-0.5 leading-snug opacity-90">
                        Enable Dynamic Pill (3D Face ID) or Ultrasonic Fingerprint, or device is PIN-only.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </SectionGroup>

            <SectionGroup label="Lock Screen Wallpaper">
              <div className="grid grid-cols-2 gap-1.5">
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
                        className="h-5 w-5 shrink-0 rounded-md border border-black/15"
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

        {/* 6. STYLE, REAR FINISH, TWO-TONE & GLYPHS */}
        {activeTab === 'materials' && (
          <>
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
                        <span className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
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

            <SectionGroup
              label="Colorway & Two-Tone"
              rightText={hasCustomColor ? 'Custom' : activeColorway.name.split(' ')[0]}
            >
              <div className="grid grid-cols-3 gap-1.5">
                {COLORWAYS.map((cw) => {
                  const selected = !hasCustomColor && config.colorwayId === cw.id;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      onClick={() =>
                        updateWithSound(
                          { colorwayId: cw.id, customBackHex: null, customFrameHex: null },
                          'glass'
                        )
                      }
                      className={`flex items-center gap-1.5 rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <span
                        className="h-4.5 w-4.5 shrink-0 rounded-full border-2"
                        style={{ backgroundColor: cw.backHex, borderColor: cw.frameHex }}
                      />
                      <span className="truncate text-[10.5px] font-semibold text-slate-800 dark:text-slate-100">
                        {cw.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/50">
                  <span className="flex items-center gap-1 font-mono-tech text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    <Palette className="h-3 w-3" /> Back
                  </span>
                  <input
                    type="color"
                    aria-label="Custom Back Color"
                    value={currentBackHex}
                    onChange={(e) => onUpdateConfig({ customBackHex: e.target.value })}
                    className="h-4.5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/50">
                  <span className="flex items-center gap-1 font-mono-tech text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    <Palette className="h-3 w-3" /> Rails
                  </span>
                  <input
                    type="color"
                    aria-label="Custom Rails Color"
                    value={currentFrameHex}
                    onChange={(e) => onUpdateConfig({ customFrameHex: e.target.value })}
                    className="h-4.5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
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
                        <span className="truncate text-[11px] font-bold text-slate-900 dark:text-white">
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
                <div className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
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
                  <div className="flex items-center justify-between gap-2 pt-1">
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

        {/* 7. NICHE HARDWARE & I/O */}
        {activeTab === 'extras' && (
          <>
            <SectionGroup label="Haptics Motor">
              <div className="grid grid-cols-2 gap-1.5">
                {HAPTICS_OPTIONS.map((hap) => {
                  const selected = config.hapticsId === hap.id;
                  return (
                    <button
                      key={hap.id}
                      type="button"
                      onClick={() => updateWithSound({ hapticsId: hap.id }, 'haptics')}
                      className={`rounded-xl border p-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {hap.id === 'z-axis' ? 'Z-Axis Coin' : 'X-Axis Flagship'}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        ${hap.bomCost} · {hap.weightG}g
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionGroup>

            <SectionGroup label="Speakers & USB-C">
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
                      <div className="text-[10.5px] font-bold text-slate-900 dark:text-white">
                        {spk.id === 'mono' ? 'Mono' : spk.id === 'hybrid-stereo' ? 'Stereo' : 'Front Dual'}
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-slate-500 dark:text-slate-400">
                        ${spk.bomCost}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {USB_OPTIONS.map((usb) => {
                  const selected = config.usbId === usb.id;
                  return (
                    <button
                      key={usb.id}
                      type="button"
                      onClick={() => updateWithSound({ usbId: usb.id }, 'io')}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white">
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
                  label="3.5mm Hi-Fi Jack (+$4)"
                  sub="Dedicated DAC + bottom I/O barrel"
                  checked={config.hasHeadphoneJack}
                  onChange={(checked) => {
                    soundEngine.playComponentSwap('io');
                    onUpdateConfig({ hasHeadphoneJack: checked });
                  }}
                />
                <QuickToggleRow
                  icon={<HardDrive className="h-3.5 w-3.5 text-violet-500" />}
                  label="microSDXC Slot (+$4)"
                  sub="Hybrid tray + internal reader cage"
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
    </aside>
  );
};

const SectionGroup: React.FC<{
  label: string;
  rightText?: string;
  children: React.ReactNode;
}> = ({ label, rightText, children }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between gap-2">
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
    className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
      checked
        ? 'border-[#0f62fe]/45 bg-[#0f62fe]/[0.06] dark:border-sky-400/45 dark:bg-sky-500/12'
        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50'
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
      className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#0f62fe] dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
);
