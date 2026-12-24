import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Copy,
  DraftingCompass,
  HelpCircle,
  Layers,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  BuildRevealOverlay,
  BuildRevealStageHud,
  BuildScannerOverlay,
} from './components/BuildRevealOverlay';
import { BuildStartOverlay } from './components/BuildStartOverlay';
import { ClosestPhoneModal } from './components/ClosestPhoneModal';
import { ConfiguratorPanel, PRESET_BUILDS } from './components/ConfiguratorPanel';
import { EngineeringDashboard } from './components/EngineeringDashboard';
import { GUIDED_STEPS, GuidedBuilderPanel } from './components/GuidedBuilderPanel';
import { PhoneViewport3D } from './components/PhoneViewport3D';
import { TutorialModal } from './components/TutorialModal';
import { CHALLENGES } from './data/challenges';
import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  COOLING_OPTIONS,
  DEFAULT_CONFIG,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  FRAMES,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  SOCS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  WALLPAPERS,
  findById,
} from './data/components';
import { findClosestRealPhones } from './data/realPhones';
import { computePhone } from './engine/packingEngine';
import {
  AppMode,
  BuildPhase,
  CameraPreset,
  Challenge,
  ConfigTab,
  PhoneConfig,
  RenderMode,
} from './types';
import { soundEngine } from './utils/soundEngine';

const SHORTCUT_VIEWS: CameraPreset[] = [
  'iso-rear',
  'iso-front',
  'back',
  'front',
  'side',
  'bottom',
];

export function App() {
  const [config, setConfig] = useState<PhoneConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<PhoneConfig[]>([]);
  const [mode, setMode] = useState<AppMode>('build');
  const [buildPhase, setBuildPhase] = useState<BuildPhase>('start');
  const [buildStep, setBuildStep] = useState<number>(0);
  const [hasStartedBuild, setHasStartedBuild] = useState<boolean>(false);
  const [activeChallenge, setActiveChallenge] = useState<Challenge>(CHALLENGES[0]);
  const [renderMode, setRenderMode] = useState<RenderMode>('realistic');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<ConfigTab>('size');

  // 3D Viewport controls
  const [explode, setExplode] = useState<number>(0);
  const [xray, setXray] = useState<number>(0);
  const [showDimensions, setShowDimensions] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso-rear');
  const [presetTick, setPresetTick] = useState<number>(0);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const viewportExportRef = useRef<(() => void) | null>(null);

  // Modals & UI feedback
  const [isMatcherOpen, setIsMatcherOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [copiedSpec, setCopiedSpec] = useState<boolean>(false);
  const [mobilePane, setMobilePane] = useState<'viewport' | 'config' | 'specs'>('viewport');

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Sync Web Audio sound engine state
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Compute full parametric hardware layout & engineering metrics
  const computed = useMemo(() => computePhone(config), [config]);

  // Live top real-phone match for subtle header badge
  const topMatch = useMemo(() => findClosestRealPhones(config, computed, 1)[0], [config, computed]);

  // Play tasteful chime when active Challenge transitions to solved!
  const prevChallengeSolvedRef = useRef<boolean>(false);
  useEffect(() => {
    if (mode !== 'challenges') {
      prevChallengeSolvedRef.current = false;
      return;
    }
    const solved = activeChallenge.rules.every((r) => r.check(config, computed));
    if (solved && !prevChallengeSolvedRef.current) {
      soundEngine.playSuccess();
    }
    prevChallengeSolvedRef.current = solved;
  }, [mode, activeChallenge, config, computed]);

  const handleUpdateConfig = useCallback((patch: Partial<PhoneConfig>) => {
    setConfig((prev) => {
      setHistory((h) => [...h.slice(-29), prev]);
      return { ...prev, ...patch };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setConfig(previous);
      soundEngine.playUndo();
      return h.slice(0, -1);
    });
  }, []);

  const handleApplyPreset = useCallback((presetId: string) => {
    const preset = PRESET_BUILDS.find((p) => p.id === presetId);
    if (preset) {
      setConfig((prev) => {
        setHistory((h) => [...h.slice(-29), prev]);
        return preset.config;
      });
      setSelectedPartId(null);
      soundEngine.playModeSwitch();
    }
  }, []);

  const handleRenderModeChange = useCallback((nextMode: RenderMode) => {
    soundEngine.playModeSwitch();
    setRenderMode(nextMode);
    if (nextMode === 'realistic') {
      setXray(0);
      setShowDimensions(false);
    } else {
      setXray(0.78);
      setShowDimensions(true);
    }
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTick((t) => t + 1);
  }, []);

  const handleToggleExplode = useCallback(() => {
    setExplode((cur) => {
      if (cur < 0.05) {
        setCameraPreset('exploded');
        setPresetTick((t) => t + 1);
        return 0.85;
      }
      if (cameraPreset === 'exploded') {
        setCameraPreset('iso-rear');
        setPresetTick((t) => t + 1);
      }
      return 0;
    });
  }, [cameraPreset]);

  // Automatic 3D framing & CAD/Studio transition for each progressive Guided Build step
  // Order: 0 Size & Rails -> 1 Cameras -> 2 Chipset -> 3 Battery -> 4 Screen & Unlock -> 5 Style -> 6 Extras
  const applyBuildStepFraming = useCallback((stepIdx: number) => {
    setExplode(0);
    setSelectedPartId(null);

    if (stepIdx === 0) {
      // Step 1: Bare machined chassis frame + rails + mm dimensions
      setRenderMode('realistic');
      setXray(0);
      setShowDimensions(true);
      setCameraPreset('iso-front');
    } else if (stepIdx === 1) {
      // Step 2: Rear camera optics, island & glossy Pear logo mount
      setRenderMode('realistic');
      setXray(0);
      setShowDimensions(false);
      setCameraPreset('iso-rear');
    } else if (stepIdx === 2 || stepIdx === 3) {
      // Steps 3–4: CAD X-Ray view as bright SoC die, cooling, battery & coils drop in
      setRenderMode('cad');
      setXray(0.84);
      setShowDimensions(false);
      setCameraPreset('iso-rear');
    } else if (stepIdx === 4) {
      // Step 5: Luminous front display, cutout & unlock method snap onto the front!
      setRenderMode('realistic');
      setXray(0);
      setShowDimensions(false);
      setCameraPreset('iso-front');
    } else {
      // Steps 6–7: Rear finish, Glyph LEDs & final extras in Studio mode
      setRenderMode('realistic');
      setXray(0);
      setShowDimensions(false);
      setCameraPreset('iso-rear');
    }
    setPresetTick((t) => t + 1);
  }, []);

  const handleStartFreshBuild = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setHistory([]);
    setMode('build');
    setHasStartedBuild(true);
    setBuildStep(0);
    setBuildPhase('steps');
    setMobilePane('config');
    applyBuildStepFraming(0);
  }, [applyBuildStepFraming]);

  const handleResumeBuild = useCallback(() => {
    setMode('build');
    setBuildPhase('steps');
    setMobilePane('config');
    applyBuildStepFraming(buildStep);
  }, [applyBuildStepFraming, buildStep]);

  const handleSelectBuildStep = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(GUIDED_STEPS.length - 1, idx));
      setBuildStep(clamped);
      applyBuildStepFraming(clamped);
    },
    [applyBuildStepFraming]
  );

  const handleFinishBuild = useCallback(() => {
    setExplode(0);
    setRenderMode('realistic');
    setXray(0);
    setShowDimensions(false);
    setCameraPreset('iso-rear');
    setPresetTick((t) => t + 1);
    setBuildPhase('scanning');
  }, []);

  const handleScanComplete = useCallback(() => {
    setBuildPhase('reveal');
  }, []);

  const handleOpenSandboxFromStart = useCallback(() => {
    setMode('sandbox');
    setRenderMode('cad');
    setXray(0.78);
    setShowDimensions(true);
    setCameraPreset('iso-rear');
    setPresetTick((t) => t + 1);
  }, []);

  const handleTweakInSandbox = useCallback(() => {
    setMode('sandbox');
    setXray(0);
    setShowDimensions(false);
  }, []);

  const handleOpenChallengesMode = useCallback(() => {
    setMode('challenges');
    setRenderMode('cad');
    setXray(0.78);
    setShowDimensions(true);
    setCameraPreset('iso-rear');
    setPresetTick((t) => t + 1);
  }, []);

  const handleHeaderModeSwitch = useCallback(
    (nextMode: AppMode) => {
      soundEngine.playModeSwitch();
      if (nextMode === 'build') {
        setMode('build');
        if (hasStartedBuild && buildPhase === 'steps') {
          applyBuildStepFraming(buildStep);
        } else {
          setBuildPhase('start');
          setRenderMode('realistic');
          setXray(0);
          setExplode(0);
          setShowDimensions(false);
          setCameraPreset('iso-rear');
          setPresetTick((t) => t + 1);
        }
        return;
      }
      if (nextMode === 'sandbox' && mode === 'build' && buildPhase === 'start') {
        handleOpenSandboxFromStart();
        return;
      }
      if (nextMode === 'challenges' && mode === 'build' && buildPhase === 'start') {
        handleOpenChallengesMode();
        return;
      }
      setMode(nextMode);
    },
    [
      mode,
      buildPhase,
      buildStep,
      hasStartedBuild,
      applyBuildStepFraming,
      handleOpenSandboxFromStart,
      handleOpenChallengesMode,
    ]
  );

  // Global keyboard shortcuts (1-7 views, C CAD/Studio, E Explode, F Front Cutaway, M Mute, Ctrl+Z Undo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        isMatcherOpen ||
        isGuideOpen ||
        (mode === 'build' && (buildPhase === 'start' || buildPhase === 'scanning'))
      ) {
        return;
      }

      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= SHORTCUT_VIEWS.length) {
        soundEngine.playModeSwitch();
        handleCameraPreset(SHORTCUT_VIEWS[num - 1]);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'c') {
        handleRenderModeChange(renderMode === 'cad' ? 'realistic' : 'cad');
      } else if (lower === 'e') {
        soundEngine.playToggle(explode < 0.05);
        handleToggleExplode();
      } else if (lower === 'm') {
        setSoundEnabled((s) => !s);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleCameraPreset,
    handleToggleExplode,
    handleRenderModeChange,
    renderMode,
    explode,
    isMatcherOpen,
    isGuideOpen,
    mode,
    buildPhase,
  ]);

  const handleCopySpec = async () => {
    const sz = findById(DISPLAY_SIZES, config.displaySizeId);
    const panel = findById(DISPLAY_PANELS, config.displayPanelId);
    const frame = findById(FRAMES, config.frameId);
    const back = findById(BACK_MATERIALS, config.backMaterialId);
    const soc = findById(SOCS, config.socId);
    const mem = findById(MEMORY_OPTIONS, config.memoryId);
    const cool = findById(COOLING_OPTIONS, config.coolingId);
    const main = findById(MAIN_CAMERAS, config.mainCameraId);
    const uw = findById(ULTRAWIDE_CAMERAS, config.ultrawideId);
    const tele = findById(TELEPHOTO_CAMERAS, config.telephotoId);
    const chem = findById(BATTERY_CHEMISTRIES, config.batteryChemistryId);
    const wallpaper = WALLPAPERS.find((w) => w.id === config.wallpaperId) ?? WALLPAPERS[0];

    const specText = [
      `PHONECAD CUSTOM HARDWARE SPEC`,
      `=============================`,
      `Dimensions: ${computed.bodyHeightMm} × ${computed.bodyWidthMm} × ${computed.bodyThicknessMm} mm (+${computed.cameraBumpMm} mm camera bump)`,
      `Weight: ${computed.totalWeightG} g | Est. Retail: $${computed.estimatedRetailUsd} (BOM $${computed.bomCostUsd})`,
      `Display: ${sz.inches}" ${panel.name} (${computed.screenToBodyRatio}% screen-to-body) · Wallpaper: ${wallpaper.name}`,
      `Chassis: ${frame.name} + ${back.name}`,
      `Compute: ${soc.name} · ${mem.label} · ${cool.name} (${computed.thermalHeadroomPct}% thermal headroom)`,
      `Cameras: Main ${main.name} | UW ${uw.name} | Tele ${tele.name}`,
      `Battery: ${config.targetBatteryMah} mAh ${chem.name} (${computed.batteryEnergyWh} Wh, ~${computed.estimatedSotHours}h SoT)`,
      `Extras: 3.5mm=${config.hasHeadphoneJack ? 'Yes' : 'No'}, microSD=${config.hasMicroSd ? 'Yes' : 'No'}, Ultrasonic FP=${config.hasUltrasonicFp ? 'Yes' : 'No'}, Satellite=${config.hasSatelliteSos ? 'Yes' : 'No'}`,
      `Closest Real Phone: ${topMatch.phone.name} (${topMatch.matchPercent}% match)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(specText);
      soundEngine.playSelect();
      setCopiedSpec(true);
      setTimeout(() => setCopiedSpec(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#f6f5f0] text-[#14171a] dark:bg-[#0e1318] dark:text-slate-100">
      {/* === TOP ENGINEERING TOOLBAR === */}
      <header className="z-30 flex h-13 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#10161e]/95">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f62fe] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950">
            <DraftingCompass className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                PhoneCAD
              </span>
              <span className="hidden rounded border border-slate-200 bg-slate-100 px-1 py-0.2 font-mono-tech text-[9px] font-semibold text-slate-600 sm:inline dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300">
                REV 3.0
              </span>
            </div>
            <div className="hidden font-mono-tech text-[10px] text-slate-500 md:block dark:text-slate-400">
              Parametric Hardware Studio
            </div>
          </div>
        </div>

        {/* Center Controls: Mode + Render Style */}
        <div className="flex items-center gap-2">
          {/* Build / Sandbox / Challenges Switcher */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              onClick={() => handleHeaderModeSwitch('build')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'build'
                  ? 'bg-[#0f62fe] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Build</span>
            </button>
            <button
              onClick={() => handleHeaderModeSwitch('sandbox')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'sandbox'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Sandbox</span>
            </button>
            <button
              onClick={() => handleHeaderModeSwitch('challenges')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'challenges'
                  ? 'bg-white text-[#0f62fe] shadow-xs dark:bg-slate-800 dark:text-sky-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Challenges</span>
            </button>
          </div>

          {/* CAD / Realistic Toggle (hidden on Start / Scanner splash so stage stays clean) */}
          {!(mode === 'build' && (buildPhase === 'start' || buildPhase === 'scanning')) && (
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                onClick={() => handleRenderModeChange('cad')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  renderMode === 'cad'
                    ? 'bg-[#0f62fe] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>CAD</span>
              </button>
              <button
                onClick={() => handleRenderModeChange('realistic')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  renderMode === 'realistic'
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Studio</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              soundEngine.playDropdown(true);
              setIsGuideOpen(true);
            }}
            title="Open PhoneCAD Interactive Guide & Shortcuts"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playDropdown(true);
              setIsMatcherOpen(true);
            }}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] lg:flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            <Smartphone className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <span>Closest Phone</span>
            <span className="rounded bg-[#0f62fe]/10 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300">
              {topMatch.matchPercent}%
            </span>
          </button>

          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo Last Component Change (Ctrl+Z)"
            className={`rounded-lg border border-slate-200 bg-white p-1.5 transition dark:border-slate-700 dark:bg-slate-800/80 ${
              history.length === 0
                ? 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) {
                soundEngine.setEnabled(true);
                soundEngine.playToggle(true);
              }
            }}
            title={soundEnabled ? 'Mute Tactile Sound Effects (M)' : 'Enable Tactile Sound Effects (M)'}
            aria-pressed={soundEnabled}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#0f62fe] dark:text-sky-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            onClick={handleCopySpec}
            title="Copy Spec Sheet to Clipboard"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copiedSpec ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={() => {
              setHistory((h) => [...h.slice(-29), config]);
              setConfig(DEFAULT_CONFIG);
              setSelectedPartId(null);
              soundEngine.playUndo();
            }}
            title="Reset to Default Build"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* === MAIN WORKSPACE: ADAPTIVE BY MODE (GUIDED BUILD vs SANDBOX / CHALLENGES) === */}
      {mode === 'build' ? (
        <>
          <main
            className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 overflow-hidden ${
              buildPhase === 'steps'
                ? 'lg:grid-cols-[365px_minmax(0,1fr)] xl:grid-cols-[395px_minmax(0,1fr)]'
                : buildPhase === 'reveal'
                  ? 'grid-rows-[minmax(240px,1fr)_minmax(0,1.15fr)] lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_520px] xl:grid-cols-[minmax(0,1fr)_560px]'
                  : ''
            }`}
          >
            {/* Guided Step Wizard (Left Pane during Steps) */}
            {buildPhase === 'steps' && (
              <div
                className={`${mobilePane === 'config' ? 'block' : 'hidden'} min-h-0 min-w-0 overflow-hidden lg:block`}
              >
                <GuidedBuilderPanel
                  stepIndex={buildStep}
                  config={config}
                  computed={computed}
                  onSelectStep={handleSelectBuildStep}
                  onUpdateConfig={handleUpdateConfig}
                  onFinishBuild={handleFinishBuild}
                  onBackToStart={() => {
                    setBuildPhase('start');
                    setRenderMode('realistic');
                    setXray(0);
                    setExplode(0);
                    setShowDimensions(false);
                    setCameraPreset('iso-rear');
                    setPresetTick((t) => t + 1);
                  }}
                />
              </div>
            )}

            {/* Interactive 3D Stage (Full-bleed for Start/Scanner, Right for Steps, Left Showcase for Reveal) */}
            <section
              className={`${
                buildPhase === 'steps' && mobilePane !== 'viewport' ? 'hidden lg:block' : 'block'
              } relative min-h-0 min-w-0 flex-1 overflow-hidden`}
            >
              <PhoneViewport3D
                config={config}
                computed={computed}
                renderMode={renderMode}
                isDark={isDark}
                explode={explode}
                xray={xray}
                showDimensions={showDimensions}
                cameraPreset={cameraPreset}
                presetTick={presetTick}
                selectedPartId={selectedPartId}
                hoveredPartId={hoveredPartId}
                assemblyStage={buildPhase === 'steps' ? buildStep : null}
                forceAutoRotate={
                  buildPhase === 'start' || buildPhase === 'scanning' || buildPhase === 'reveal'
                }
                hideHud={
                  buildPhase === 'start' || buildPhase === 'scanning' || buildPhase === 'reveal'
                }
                showGuidedTelemetry={buildPhase === 'steps'}
                exportTriggerRef={viewportExportRef}
                onExplodeChange={setExplode}
                onToggleExplode={handleToggleExplode}
                onToggleDark={() => {
                  soundEngine.playToggle(!isDark);
                  setIsDark((d) => !d);
                }}
                onXrayChange={setXray}
                onToggleDimensions={() => setShowDimensions((s) => !s)}
                onCameraPreset={handleCameraPreset}
                onSelectPart={(id) => {
                  if (id) soundEngine.playSelect();
                  setSelectedPartId(id);
                }}
                onHoverPart={setHoveredPartId}
                onColorwayChange={(id) =>
                  handleUpdateConfig({ colorwayId: id, customBackHex: null, customFrameHex: null })
                }
                onJumpToTab={setActiveTab}
              />

              {buildPhase === 'start' && (
                <BuildStartOverlay
                  hasStartedBefore={hasStartedBuild}
                  onStartFresh={handleStartFreshBuild}
                  onResumeBuild={handleResumeBuild}
                  onOpenSandbox={handleOpenSandboxFromStart}
                  onOpenChallenges={handleOpenChallengesMode}
                />
              )}

              {buildPhase === 'scanning' && (
                <BuildScannerOverlay
                  config={config}
                  computed={computed}
                  onComplete={handleScanComplete}
                />
              )}

              {buildPhase === 'reveal' && (
                <BuildRevealStageHud
                  computed={computed}
                  onExportPng={() => viewportExportRef.current?.()}
                />
              )}
            </section>

            {/* Right Reveal Match Card (Dedicated split pane on Reveal so 3D phone sits unobstructed!) */}
            {buildPhase === 'reveal' && (
              <div className="min-h-0 min-w-0 overflow-hidden">
                <BuildRevealOverlay
                  config={config}
                  computed={computed}
                  onTweakInSandbox={handleTweakInSandbox}
                  onBuildAnother={handleStartFreshBuild}
                  onEditSteps={() => {
                    setBuildPhase('steps');
                    applyBuildStepFraming(buildStep);
                  }}
                  onExportPng={() => viewportExportRef.current?.()}
                />
              </div>
            )}
          </main>

          {/* Mobile Bottom Pane Switcher for Guided Build Steps (< lg) */}
          {buildPhase === 'steps' && (
            <nav className="grid shrink-0 grid-cols-2 border-t border-slate-200 bg-white p-1 lg:hidden dark:border-slate-800 dark:bg-[#10161e]">
              <button
                onClick={() => setMobilePane('config')}
                className={`rounded-md py-2 font-mono-tech text-xs font-semibold ${
                  mobilePane === 'config'
                    ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Step {buildStep + 1}: {GUIDED_STEPS[buildStep]?.shortLabel}
              </button>
              <button
                onClick={() => setMobilePane('viewport')}
                className={`rounded-md py-2 font-mono-tech text-xs font-semibold ${
                  mobilePane === 'viewport'
                    ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                3D Phone (${computed.estimatedRetailUsd})
              </button>
            </nav>
          )}
        </>
      ) : (
        <>
          <main className="grid min-h-0 min-w-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[315px_minmax(0,1fr)_305px] xl:grid-cols-[335px_minmax(0,1fr)_320px]">
            {/* Left: Hardware Configurator */}
            <div className={`${mobilePane === 'config' ? 'block' : 'hidden'} min-h-0 min-w-0 overflow-hidden lg:block`}>
              <ConfiguratorPanel
                config={config}
                computed={computed}
                activeTab={activeTab}
                onTabChange={(t) => {
                  soundEngine.playDropdown(true);
                  setActiveTab(t);
                }}
                onUpdateConfig={handleUpdateConfig}
                onApplyPreset={handleApplyPreset}
              />
            </div>

            {/* Center: Interactive 3D CAD / Studio Viewport */}
            <section className={`${mobilePane === 'viewport' ? 'block' : 'hidden'} relative min-h-0 min-w-0 flex-1 overflow-hidden lg:block`}>
              <PhoneViewport3D
                config={config}
                computed={computed}
                renderMode={renderMode}
                isDark={isDark}
                explode={explode}
                xray={xray}
                showDimensions={showDimensions}
                cameraPreset={cameraPreset}
                presetTick={presetTick}
                selectedPartId={selectedPartId}
                hoveredPartId={hoveredPartId}
                onExplodeChange={setExplode}
                onToggleExplode={handleToggleExplode}
                onToggleDark={() => {
                  soundEngine.playToggle(!isDark);
                  setIsDark((d) => !d);
                }}
                onXrayChange={setXray}
                onToggleDimensions={() => setShowDimensions((s) => !s)}
                onCameraPreset={handleCameraPreset}
                onSelectPart={(id) => {
                  if (id) soundEngine.playSelect();
                  setSelectedPartId(id);
                }}
                onHoverPart={setHoveredPartId}
                onColorwayChange={(id) =>
                  handleUpdateConfig({ colorwayId: id, customBackHex: null, customFrameHex: null })
                }
                onJumpToTab={setActiveTab}
              />
            </section>

            {/* Right: Engineering Telemetry & Challenge Checklist */}
            <div className={`${mobilePane === 'specs' ? 'block' : 'hidden'} min-h-0 lg:block`}>
              <EngineeringDashboard
                mode={mode}
                activeChallenge={activeChallenge}
                onSelectChallenge={setActiveChallenge}
                config={config}
                computed={computed}
                onOpenMatcher={() => {
                  soundEngine.playDropdown(true);
                  setIsMatcherOpen(true);
                }}
              />
            </div>
          </main>

          {/* Mobile Bottom Pane Switcher (< lg) */}
          <nav className="grid shrink-0 grid-cols-3 border-t border-slate-200 bg-white p-1 lg:hidden dark:border-slate-800 dark:bg-[#10161e]">
            {(
              [
                { id: 'config', label: 'Components' },
                { id: 'viewport', label: '3D CAD View' },
                { id: 'specs', label: `Specs ($${computed.estimatedRetailUsd})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setMobilePane(item.id)}
                className={`rounded-md py-2 font-mono-tech text-xs font-semibold ${
                  mobilePane === item.id
                    ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </>
      )}

      {/* === CLOSEST REAL PHONE MODAL === */}
      <ClosestPhoneModal
        isOpen={isMatcherOpen}
        onClose={() => setIsMatcherOpen(false)}
        config={config}
        computed={computed}
      />

      {/* === INTERACTIVE TUTORIAL / GUIDE MODAL === */}
      <TutorialModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}

export default App;
