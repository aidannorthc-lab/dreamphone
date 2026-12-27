import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Box,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  DraftingCompass,
  HelpCircle,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  RotateCcw,
  RotateCw,
  Ruler,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Undo2,
  Video,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  BuildRevealOverlay,
  BuildScannerOverlay,
} from './components/BuildRevealOverlay';
import { SavedPhonesModal } from './components/SavedPhonesModal';
import { CURRENCY_LIST, useCurrency } from './utils/currency';
import { useLiveSheetDrag } from './utils/useSheetDrag';
import {
  SavedPhoneEntry,
  copyOrShareBuildLink,
  createSavedPhoneEntry,
  loadSavedPhones,
  parseSharedBuildFromUrl,
  persistSavedPhones,
} from './utils/savedPhones';
import { BuildStartOverlay } from './components/BuildStartOverlay';
import { ClosestPhoneModal } from './components/ClosestPhoneModal';
import { ConfiguratorPanel, PRESET_BUILDS } from './components/ConfiguratorPanel';
import { EngineeringDashboard } from './components/EngineeringDashboard';
import { GUIDED_STEPS, GuidedBuilderPanel } from './components/GuidedBuilderPanel';
import { PhoneViewport3D, VIEW_PRESET_OPTIONS } from './components/PhoneViewport3D';
import { TutorialModal } from './components/TutorialModal';
import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  COOLING_OPTIONS,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  FRAMES,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  SOCS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  WALLPAPERS,
  createDefaultConfig,
  findById,
} from './data/components';
import { findClosestRealPhones } from './data/realPhones';
import { computePhone } from './engine/packingEngine';
import {
  AppMode,
  BuildPhase,
  CameraPreset,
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
  const [sharedInitial] = useState(() => parseSharedBuildFromUrl());
  const [config, setConfig] = useState<PhoneConfig>(() =>
    sharedInitial ? sharedInitial.config : createDefaultConfig()
  );
  const [history, setHistory] = useState<PhoneConfig[]>([]);
  const [mode, setMode] = useState<AppMode>(() => (sharedInitial ? 'sandbox' : 'build'));
  const [buildPhase, setBuildPhase] = useState<BuildPhase>('start');
  const [buildStep, setBuildStep] = useState<number>(0);
  const [hasStartedBuild, setHasStartedBuild] = useState<boolean>(() => Boolean(sharedInitial));
  const [savedPhones, setSavedPhones] = useState<SavedPhoneEntry[]>(() => loadSavedPhones());
  const [isSavedPhonesOpen, setIsSavedPhonesOpen] = useState<boolean>(false);
  const [sharedLinkCopied, setSharedLinkCopied] = useState<boolean>(false);
  const [sharedBannerName, setSharedBannerName] = useState<string | null>(() =>
    sharedInitial ? sharedInitial.name ?? 'Shared Custom Phone' : null
  );
  const [renderMode, setRenderMode] = useState<RenderMode>('realistic');
  const [isHybridUnlocked, setIsHybridUnlocked] = useState<boolean>(false);
  const [isHybridOverlay, setIsHybridOverlay] = useState<boolean>(false);
  const [secretUnlockToast, setSecretUnlockToast] = useState<boolean>(false);
  const [flourishTrigger, setFlourishTrigger] = useState<{ id: number; durationMs: number } | null>(null);
  const flourishCounterRef = useRef<number>(0);
  const flipTimestampsRef = useRef<number[]>([]);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<ConfigTab>('size');

  // 3D Viewport controls (merged cleanly into the top bar!)
  const [explode, setExplode] = useState<number>(0);
  const [isExplodeOpen, setIsExplodeOpen] = useState<boolean>(false);
  const [xray, setXray] = useState<number>(0);
  const [showDimensions, setShowDimensions] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [snapshotSaved, setSnapshotSaved] = useState<boolean>(false);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso-rear');
  const [presetTick, setPresetTick] = useState<number>(0);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const viewportExportRef = useRef<(() => void) | null>(null);
  const viewMenuDesktopRef = useRef<HTMLDivElement | null>(null);
  const viewMenuMobileRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const moreMenuMobileRef = useRef<HTMLDivElement | null>(null);

  // Modals, Mobile Split-Screen & UI feedback
  const { currency, meta: currencyMeta, setCurrency, cycleCurrency, formatPrice, formatRetail } =
    useCurrency();
  const [isMatcherOpen, setIsMatcherOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [copiedSpec, setCopiedSpec] = useState<boolean>(false);
  const [isMobile3DFullscreen, setIsMobile3DFullscreen] = useState<boolean>(false);
  const [isMobileSpecsOpen, setIsMobileSpecsOpen] = useState<boolean>(false);
  const [isRevealCollapsed, setIsRevealCollapsed] = useState<boolean>(false);
  const [matchReturnMode, setMatchReturnMode] = useState<AppMode>('build');
  const [matchScanCount, setMatchScanCount] = useState<number>(0);
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 844
  );
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(false);
  const canBrowserFullscreen =
    typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);

  useEffect(() => {
    const onFsChange = () => setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen rejection on unsupported mobile browsers (e.g. iOS Safari)
    }
  }, []);

  // Reactive viewport breakpoints for mobile portrait split-screen & adaptive mobile WebGL tier
  const [isPhonePortrait, setIsPhonePortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [isMobileGpu, setIsMobileGpu] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 1023px), (pointer: coarse)').matches
      : false
  );

  useEffect(() => {
    const mqPhone = window.matchMedia('(max-width: 767px)');
    const mqGpu = window.matchMedia('(max-width: 1023px), (pointer: coarse)');
    const update = () => {
      setIsPhonePortrait(mqPhone.matches);
      setIsMobileGpu(mqGpu.matches);
      setViewportHeight(window.innerHeight);
      if (!mqPhone.matches) {
        setIsMobile3DFullscreen(false);
        setIsRevealCollapsed(false);
      }
    };
    update();
    mqPhone.addEventListener('change', update);
    mqGpu.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      mqPhone.removeEventListener('change', update);
      mqGpu.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Sync Tailwind dark class & mobile browser status-bar theme-color on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#10161e' : '#f6f5f0');
    }
  }, [isDark]);

  // Sync Web Audio sound engine state
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Close top-bar camera view menu on outside click / Escape
  useEffect(() => {
    if (!isViewMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = viewMenuDesktopRef.current?.contains(target);
      const inMobile = viewMenuMobileRef.current?.contains(target);
      if (!inDesktop && !inMobile) setIsViewMenuOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsViewMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isViewMenuOpen]);

  // Close mobile overflow menu on outside click / Escape
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTablet = moreMenuRef.current?.contains(target);
      const inMobile = moreMenuMobileRef.current?.contains(target);
      if (!inTablet && !inMobile) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isMoreMenuOpen]);

  // Phone Back button / swipe-back exits Full-Screen 3D (docked bottom menu) cleanly instead of navigating away!
  const fullscreenHistoryPushedRef = useRef<boolean>(false);
  const isRevealMode = mode === 'build' && buildPhase === 'reveal';
  const isSheetDockedFullscreen = isRevealMode
    ? isRevealCollapsed
    : isMobile3DFullscreen;

  const syncFullscreenHistory = useCallback((enteringFullscreen: boolean) => {
    if (enteringFullscreen) {
      if (!fullscreenHistoryPushedRef.current) {
        try {
          window.history.pushState({ phonecadFullscreen3D: true }, '');
          fullscreenHistoryPushedRef.current = true;
        } catch {
          // Ignore history errors in restricted environments
        }
      }
    } else if (fullscreenHistoryPushedRef.current) {
      fullscreenHistoryPushedRef.current = false;
      if (window.history.state?.phonecadFullscreen3D) {
        window.history.back();
      }
    }
  }, []);

  const handleSetMobileSheetCollapsed = useCallback(
    (collapsed: boolean) => {
      soundEngine.playModeSwitch();
      setIsMobile3DFullscreen(collapsed);
      syncFullscreenHistory(collapsed);
    },
    [syncFullscreenHistory]
  );

  const handleSetRevealCollapsed = useCallback(
    (collapsed: boolean) => {
      soundEngine.playModeSwitch();
      setIsRevealCollapsed(collapsed);
      syncFullscreenHistory(collapsed);
    },
    [syncFullscreenHistory]
  );

  const handleToggleMobileFullscreen = useCallback(() => {
    if (isRevealMode) {
      const next = !isRevealCollapsed;
      soundEngine.playModeSwitch();
      setIsRevealCollapsed(next);
      syncFullscreenHistory(next);
      return;
    }
    const next = !isMobile3DFullscreen;
    soundEngine.playModeSwitch();
    setIsMobile3DFullscreen(next);
    syncFullscreenHistory(next);
  }, [isRevealMode, isRevealCollapsed, isMobile3DFullscreen, syncFullscreenHistory]);

  useEffect(() => {
    const onPopState = () => {
      if (isRevealMode && isRevealCollapsed) {
        fullscreenHistoryPushedRef.current = false;
        soundEngine.playModeSwitch();
        setIsRevealCollapsed(false);
      } else if (isMobile3DFullscreen) {
        fullscreenHistoryPushedRef.current = false;
        soundEngine.playModeSwitch();
        setIsMobile3DFullscreen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isRevealMode, isRevealCollapsed, isMobile3DFullscreen]);

  // Close mobile specs drawer on Escape
  useEffect(() => {
    if (!isMobileSpecsOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileSpecsOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isMobileSpecsOpen]);

  const handleSnapshotSaved = useCallback(() => {
    setSnapshotSaved(true);
    window.setTimeout(() => setSnapshotSaved(false), 1800);
  }, []);

  const showViewportToolbar =
    mode !== 'build' || buildPhase === 'steps';
  const currentViewOption =
    VIEW_PRESET_OPTIONS.find((v) => v.id === cameraPreset) ?? VIEW_PRESET_OPTIONS[0];

  // Compute full parametric hardware layout & engineering metrics
  const computed = useMemo(() => computePhone(config), [config]);

  // Live top real-phone match for subtle header badge
  const topMatch = useMemo(() => findClosestRealPhones(config, computed, 1)[0], [config, computed]);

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
      setIsHybridOverlay(false);
      setXray(0.78);
      setShowDimensions(true);
    }
  }, []);

  const triggerFlourish = useCallback((durationMs: number) => {
    flourishCounterRef.current += 1;
    setFlourishTrigger({ id: flourishCounterRef.current, durationMs });
  }, []);

  const handleToggleHybridOverlay = useCallback(() => {
    setIsHybridOverlay((prev) => {
      const next = !prev;
      soundEngine.playToggle(next);
      if (next) {
        setRenderMode('realistic');
        setXray(0);
        setShowDimensions(false);
        triggerFlourish(1150);
      }
      return next;
    });
  }, [triggerFlourish]);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTick((t) => t + 1);
  }, []);

  const handleDoubleTapFlip = useCallback(() => {
    setCameraPreset((prev) =>
      prev === 'iso-front' || prev === 'front' ? 'iso-rear' : 'iso-front'
    );
    setPresetTick((t) => t + 1);

    // Secret Easter Egg: 5 double-tap flips within 10s unlocks Hybrid CAD/Studio for this session!
    if (!isHybridUnlocked) {
      const now = performance.now();
      const recent = flipTimestampsRef.current.filter((ts) => now - ts <= 10_000);
      recent.push(now);
      flipTimestampsRef.current = recent;

      if (recent.length >= 5) {
        flipTimestampsRef.current = [];
        setIsHybridUnlocked(true);
        setIsHybridOverlay(true);
        setRenderMode('realistic');
        setXray(0);
        setShowDimensions(false);
        setSecretUnlockToast(true);
        soundEngine.playSecretUnlock();
        triggerFlourish(1200);
        window.setTimeout(() => setSecretUnlockToast(false), 3800);
        return;
      }
    }

    soundEngine.playModeSwitch();
  }, [isHybridUnlocked, triggerFlourish]);

  const handleToggleExplode = useCallback(() => {
    if (isExplodeOpen || explode >= 0.05) {
      setIsExplodeOpen(false);
      setExplode(0);
      if (cameraPreset === 'exploded') {
        setCameraPreset('iso-rear');
        setPresetTick((t) => t + 1);
      }
    } else {
      setIsExplodeOpen(true);
      setExplode(0.85);
      setCameraPreset('exploded');
      setPresetTick((t) => t + 1);
    }
  }, [isExplodeOpen, explode, cameraPreset]);

  const handleExplodeSliderRelease = useCallback(() => {
    if (explode <= 0.005) {
      setExplode(0);
      setIsExplodeOpen(false);
      if (cameraPreset === 'exploded') {
        setCameraPreset('iso-rear');
        setPresetTick((t) => t + 1);
      }
    }
  }, [explode, cameraPreset]);

  // Automatic 3D framing & CAD/Studio transition for each progressive Guided Build step
  // Order: 0 Size & Rails -> 1 Cameras -> 2 Chipset -> 3 Battery -> 4 Screen & Unlock -> 5 Style -> 6 Extras
  const applyBuildStepFraming = useCallback((stepIdx: number) => {
    setExplode(0);
    setIsExplodeOpen(false);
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
    setConfig(createDefaultConfig());
    setHistory([]);
    setMode('build');
    setHasStartedBuild(true);
    setBuildStep(0);
    setBuildPhase('steps');
    setIsMobile3DFullscreen(false);
    setIsMobileSpecsOpen(false);
    applyBuildStepFraming(0);
  }, [applyBuildStepFraming]);

  const handleResumeBuild = useCallback(() => {
    setMode('build');
    setBuildPhase('steps');
    setIsMobile3DFullscreen(false);
    setIsMobileSpecsOpen(false);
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

  const handleOpenClosestMatch = useCallback(
    (origin?: AppMode) => {
      const nextScanNum = matchScanCount + 1;
      const durationMs = nextScanNum <= 1 ? 1550 : 1050;
      setMatchReturnMode(origin ?? mode);
      setMatchScanCount(nextScanNum);
      setExplode(0);
      setIsExplodeOpen(false);
      setIsMobile3DFullscreen(false);
      setIsRevealCollapsed(false);
      setIsMobileSpecsOpen(false);
      setIsMatcherOpen(false);
      setRenderMode('realistic');
      setXray(0);
      setShowDimensions(false);
      setCameraPreset('iso-rear');
      setPresetTick((t) => t + 1);
      setMode('build');
      setBuildPhase('scanning');
      triggerFlourish(durationMs);
    },
    [mode, matchScanCount, triggerFlourish]
  );

  const handleFinishBuild = useCallback(() => {
    handleOpenClosestMatch('build');
  }, [handleOpenClosestMatch]);

  const handleScanComplete = useCallback(() => {
    setIsRevealCollapsed(false);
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
      setMode(nextMode);
    },
    [
      mode,
      buildPhase,
      buildStep,
      hasStartedBuild,
      applyBuildStepFraming,
      handleOpenSandboxFromStart,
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

  const handleSaveCurrentPhone = useCallback(
    (customName?: string) => {
      const entry = createSavedPhoneEntry(
        config,
        computed,
        topMatch.phone.name,
        topMatch.matchPercent,
        customName
      );
      setSavedPhones((prev) => {
        const next = [entry, ...prev];
        persistSavedPhones(next);
        return next;
      });
    },
    [config, computed, topMatch]
  );

  const handleLoadSavedPhone = useCallback((entry: SavedPhoneEntry) => {
    setHistory((h) => [...h.slice(-29), config]);
    setConfig({ ...entry.config });
    setHasStartedBuild(true);
    setMode('sandbox');
    setRenderMode('realistic');
    setExplode(0);
    setXray(0);
    setCameraPreset('iso-rear');
    setPresetTick((t) => t + 1);
    setSelectedPartId(null);
  }, [config]);

  const handleDeleteSavedPhone = useCallback((id: string) => {
    setSavedPhones((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedPhones(next);
      return next;
    });
  }, []);

  const handleShareCurrentLink = useCallback(
    async (customName?: string) => {
      const res = await copyOrShareBuildLink(config, customName);
      if (res.shared) {
        soundEngine.playSelect();
        setSharedLinkCopied(true);
        window.setTimeout(() => setSharedLinkCopied(false), 2000);
      }
    },
    [config]
  );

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
      `Weight: ${computed.totalWeightG} g | Est. Retail: ${formatRetail(computed.estimatedRetailUsd)} (BOM ${formatPrice(computed.bomCostUsd)})`,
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

  const renderViewportControls = (menuRef: React.RefObject<HTMLDivElement | null>, compactMobile = false) => (
    <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/85 p-0.5 dark:border-slate-700 dark:bg-slate-900">
      {/* Camera View Dropdown */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDropdown(!isViewMenuOpen);
            setIsViewMenuOpen((o) => !o);
          }}
          aria-expanded={isViewMenuOpen}
          aria-haspopup="listbox"
          title="Camera View Position (Keys 1–6)"
          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#0f62fe] px-2 py-1 font-mono-tech text-[11px] font-semibold text-white transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Video className="h-3.5 w-3.5" />
          <span>{currentViewOption.label}</span>
          <ChevronDown
            className={`h-3 w-3 transition-transform duration-150 ${isViewMenuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isViewMenuOpen && (
          <div
            role="listbox"
            aria-label="Camera View Position"
            className="absolute top-full left-0 z-50 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white/98 p-1.5 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#111824]/98 dark:text-slate-100"
          >
            <div className="px-2 py-1 font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              Camera View Position
            </div>
            {VIEW_PRESET_OPTIONS.map((opt) => {
              const active = cameraPreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    soundEngine.playModeSwitch();
                    handleCameraPreset(opt.id);
                    setIsViewMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                    active
                      ? 'bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                    <div className="font-mono-tech text-[10px] text-slate-400">{opt.sub}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.2 font-mono-tech text-[9px] text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                      {opt.shortcut}
                    </kbd>
                    {active && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Explode Toggle + Minimal Slide Bar Popover (stays open until toggled off OR released at 0%) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            soundEngine.playToggle(!isExplodeOpen && explode < 0.05);
            handleToggleExplode();
          }}
          title={isExplodeOpen ? 'Collapse Exploded Layers (E)' : 'Explode Hardware Layers (E)'}
          aria-pressed={isExplodeOpen || explode > 0.02}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            isExplodeOpen || explode > 0.02
              ? 'bg-[#0f62fe] text-white shadow-2xs dark:bg-sky-500 dark:text-slate-950'
              : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span className={compactMobile ? 'hidden sm:inline' : 'hidden xl:inline'}>Explode</span>
          {(isExplodeOpen || explode > 0.02) && (
            <span className="font-mono-tech text-[10px] font-bold opacity-90">
              {Math.round(explode * 100)}%
            </span>
          )}
        </button>

        {isExplodeOpen && (
          <div className="absolute top-full left-1/2 z-50 mt-2 w-44 -translate-x-1/2 rounded-xl border border-slate-200 bg-white/96 px-3 py-2 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#111824]/96 dark:text-slate-100">
            <input
              type="range"
              aria-label="Explode Distance"
              min={0}
              max={1}
              step={0.01}
              value={explode}
              onChange={(e) => {
                soundEngine.playSliderTick();
                setExplode(parseFloat(e.target.value));
              }}
              onPointerUp={handleExplodeSliderRelease}
              onMouseUp={handleExplodeSliderRelease}
              onTouchEnd={handleExplodeSliderRelease}
              onKeyUp={handleExplodeSliderRelease}
              className="tech-slider w-full"
            />
          </div>
        )}
      </div>

      {/* Light / Dark Theme Toggle */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playToggle(!isDark);
          setIsDark((d) => !d);
        }}
        title={
          isDark
            ? 'Switch to Light Theme (Tech Cool Studio)'
            : 'Switch to Dark Theme (Dramatic Rim Studio)'
        }
        aria-pressed={isDark}
        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
          isDark
            ? 'bg-amber-400/18 text-amber-300 hover:bg-amber-400/25'
            : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        <span className={compactMobile ? 'hidden sm:inline' : 'hidden xl:inline'}>
          {isDark ? 'Dark' : 'Light'}
        </span>
      </button>

      {/* Dimensions Toggle */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playToggle(!showDimensions);
          setShowDimensions((s) => !s);
        }}
        title="Toggle 3D Millimeter Dimensions"
        aria-pressed={showDimensions}
        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1 font-mono-tech text-[11px] font-medium transition ${
          showDimensions
            ? 'bg-slate-900 text-white dark:bg-sky-400/20 dark:text-sky-300'
            : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <Ruler className="h-3.5 w-3.5" />
        <span className="hidden 2xl:inline">Dims</span>
      </button>

      {/* Turntable Spin Toggle */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playToggle(!autoRotate);
          setAutoRotate((v) => !v);
        }}
        title={autoRotate ? 'Stop Turntable Auto-Rotate' : 'Start Turntable Auto-Rotate'}
        aria-pressed={autoRotate}
        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1 font-mono-tech text-[11px] font-medium transition ${
          autoRotate
            ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
            : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <RotateCw
          className={`h-3.5 w-3.5 ${autoRotate ? 'animate-[spin_5s_linear_infinite]' : ''}`}
        />
        <span className="hidden 2xl:inline">Spin</span>
      </button>

      {/* Export PNG Button */}
      <button
        type="button"
        onClick={() => viewportExportRef.current?.()}
        title="Export High-Res PNG Snapshot"
        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1 font-mono-tech text-[11px] font-medium transition ${
          snapshotSaved
            ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
            : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        {snapshotSaved ? <Check className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
        <span className="hidden 2xl:inline">{snapshotSaved ? 'Saved' : 'PNG'}</span>
      </button>
    </div>
  );

  const errorWarningCount = useMemo(
    () => computed.warnings.filter((w) => w.severity === 'error').length,
    [computed.warnings]
  );
  // Live 1:1 mobile bottom-sheet drag state (both Builder/Sandbox & Closest Match share identical UP/DOWN drag & snap physics!)
  const configExpandedPx = Math.round(viewportHeight * 0.45);
  const configCollapsedPx = 46;
  const configMaxTravelPx = Math.max(120, configExpandedPx - configCollapsedPx);
  const configSheetDrag = useLiveSheetDrag({
    enabled: isPhonePortrait && showViewportToolbar,
    isCollapsed: isMobile3DFullscreen,
    maxTravelPx: configMaxTravelPx,
    onSnap: handleSetMobileSheetCollapsed,
  });

  const revealExpandedPx = Math.round(viewportHeight * 0.85);
  const revealCollapsedPx = 48;
  const revealMaxTravelPx = Math.max(200, revealExpandedPx - revealCollapsedPx);
  const revealSheetDrag = useLiveSheetDrag({
    enabled: isPhonePortrait && isRevealMode,
    isCollapsed: isRevealCollapsed,
    maxTravelPx: revealMaxTravelPx,
    onSnap: handleSetRevealCollapsed,
  });

  const configVisibleSheetPx = isPhonePortrait
    ? Math.max(0, configExpandedPx - configSheetDrag.currentTranslateY)
    : 0;
  const revealVisibleSheetPx = isPhonePortrait
    ? Math.min(viewportHeight * 0.52, Math.max(0, revealExpandedPx - revealSheetDrag.currentTranslateY))
    : 0;
  const mobileBottomInsetPx =
    !isPhonePortrait
      ? 0
      : isRevealMode
        ? revealVisibleSheetPx
        : showViewportToolbar
          ? configVisibleSheetPx
          : 0;

  const isCompactSplitViewport = isPhonePortrait && showViewportToolbar;

  // Shared ⋯ Overflow Menu Dropdown Content (used on both mobile floating top bar & tablet header)
  const renderMoreMenuDropdown = () => (
    <div className="absolute top-full right-0 z-50 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white/98 p-1.5 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#111824]/98 dark:text-slate-100">
      <button
        type="button"
        disabled={history.length === 0}
        onClick={() => {
          handleUndo();
          setIsMoreMenuOpen(false);
        }}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
          history.length === 0
            ? 'cursor-not-allowed opacity-40'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <span className="flex items-center gap-2">
          <Undo2 className="h-3.5 w-3.5" />
          <span>Undo Last Change</span>
        </span>
      </button>

      {canBrowserFullscreen && (
        <button
          type="button"
          onClick={() => {
            handleToggleBrowserFullscreen();
            setIsMoreMenuOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2">
            {isBrowserFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span>{isBrowserFullscreen ? 'Exit Fullscreen App' : 'Fullscreen App'}</span>
          </span>
        </button>
      )}

      {showViewportToolbar && (
        <>
          <button
            type="button"
            onClick={() => {
              soundEngine.playToggle(!showDimensions);
              setShowDimensions((s) => !s);
              setIsMoreMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              <Ruler className="h-3.5 w-3.5" />
              <span>3D Millimeter Dims</span>
            </span>
            {showDimensions && <Check className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playToggle(!autoRotate);
              setAutoRotate((v) => !v);
              setIsMoreMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              <RotateCw className="h-3.5 w-3.5" />
              <span>Turntable Spin</span>
            </span>
            {autoRotate && <Check className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
          </button>

          <button
            type="button"
            onClick={() => {
              viewportExportRef.current?.();
              setIsMoreMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              <Camera className="h-3.5 w-3.5" />
              <span>{snapshotSaved ? 'Saved PNG!' : 'Export PNG Snapshot'}</span>
            </span>
          </button>

          <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />
        </>
      )}

      <div className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium">
        <span className="text-slate-700 dark:text-slate-200">Currency</span>
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/90 p-0.5 dark:border-slate-700 dark:bg-slate-900">
          {CURRENCY_LIST.map((c) => {
            const active = currency === c.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setCurrency(c.code);
                }}
                aria-pressed={active}
                title={`Switch prices to ${c.label}`}
                className={`rounded-md px-2 py-0.5 font-mono-tech text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#0f62fe] text-white shadow-2xs dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {c.symbol}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          const next = !soundEnabled;
          setSoundEnabled(next);
          if (next) {
            soundEngine.setEnabled(true);
            soundEngine.playToggle(true);
          }
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2">
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span>Sound Effects</span>
        </span>
        <span className="font-mono-tech text-[10px] text-slate-400">
          {soundEnabled ? 'ON' : 'OFF'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          handleShareCurrentLink();
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2">
          {sharedLinkCopied ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Share2 className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
          )}
          <span>{sharedLinkCopied ? 'Link Copied!' : 'Share Phone Link'}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          soundEngine.playDropdown(true);
          setIsSavedPhonesOpen(true);
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2">
          <Bookmark className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
          <span>Saved Phones</span>
        </span>
        {savedPhones.length > 0 && (
          <span className="rounded bg-[#0f62fe]/12 px-1.5 py-0.2 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300">
            {savedPhones.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          handleCopySpec();
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2">
          {copiedSpec ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copiedSpec ? 'Spec Copied!' : 'Copy Spec Sheet'}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          soundEngine.playDropdown(true);
          setIsGuideOpen(true);
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2">
          <HelpCircle className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
          <span>Guide &amp; Shortcuts</span>
        </span>
      </button>

      <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />

      <button
        type="button"
        onClick={() => {
          setHistory((h) => [...h.slice(-29), config]);
          setConfig(createDefaultConfig());
          setSelectedPartId(null);
          soundEngine.playUndo();
          setIsMoreMenuOpen(false);
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Reset to Default</span>
      </button>
    </div>
  );

  const isWelcomeScreen = mode === 'build' && buildPhase === 'start';

  // Floating Frosted Top Controls on Mobile (< md) — hidden on Welcome screen until user starts!
  const renderMobileFloatingTopBar = () => {
    if (isWelcomeScreen) return null;
    const isDarkStage = isDark && renderMode === 'realistic';
    const pillSurface = isDarkStage
      ? 'border-slate-700/80 bg-[#101723]/78 text-slate-100'
      : 'border-white/65 bg-white/78 text-slate-800 dark:border-slate-700/80 dark:bg-[#101723]/80 dark:text-slate-100';

    return (
      <div className="pointer-events-none safe-top absolute inset-x-2 top-2 z-30 flex items-center gap-1 md:hidden">
        {/* Specs Button (replaces PhoneCAD logo) */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playDropdown(true);
            setIsMobileSpecsOpen(true);
          }}
          aria-label="Open Engineering Readout and 5-Axis Radar Specs"
          className={`pointer-events-auto flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2 py-1.5 font-mono-tech text-[10px] font-bold shadow-sm backdrop-blur-md transition active:scale-95 ${pillSurface}`}
        >
          <SlidersHorizontal className="h-3 w-3 text-[#0f62fe] dark:text-sky-400" />
          <span>Specs</span>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              computed.isFeasible ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
          />
        </button>

        {/* CAD / Studio Segmented Pill (expands to span available width cleanly) */}
        {showViewportToolbar ? (
          <div className={`pointer-events-auto flex min-w-0 flex-1 items-center overflow-hidden rounded-xl border p-0.5 shadow-sm backdrop-blur-md ${pillSurface}`}>
            <button
              type="button"
              onClick={() => handleRenderModeChange('cad')}
              className={`flex min-w-0 items-center justify-center whitespace-nowrap rounded-lg py-1 text-[10px] font-semibold transition ${
                isHybridUnlocked ? 'flex-auto gap-0.5 px-1' : 'flex-1 gap-1 px-1.5'
              } ${
                renderMode === 'cad'
                  ? 'bg-[#0f62fe] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Box className="h-3 w-3 shrink-0" />
              <span>CAD</span>
            </button>
            <button
              type="button"
              onClick={() => handleRenderModeChange('realistic')}
              className={`flex min-w-0 items-center justify-center whitespace-nowrap rounded-lg py-1 text-[10px] font-semibold transition ${
                isHybridUnlocked ? 'flex-auto gap-0.5 px-1' : 'flex-1 gap-1 px-1.5'
              } ${
                renderMode === 'realistic'
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Studio</span>
            </button>
            {isHybridUnlocked && (
              <button
                type="button"
                onClick={handleToggleHybridOverlay}
                aria-label="Toggle Hybrid CAD/Studio Overlay"
                aria-pressed={isHybridOverlay}
                title="Secret Hybrid CAD / Studio Overlay"
                className={`ml-0.5 flex shrink-0 items-center justify-center rounded-lg px-1 py-1 transition ${
                  isHybridOverlay
                    ? 'bg-gradient-to-tr from-[#0f62fe] via-sky-400 to-violet-500 text-white shadow-[0_0_10px_rgba(56,189,248,0.65)]'
                    : 'text-sky-600/80 hover:bg-sky-500/10 hover:text-sky-600 dark:text-sky-400/80 dark:hover:text-sky-300'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Explode + Theme + Icon-Only Full-Screen 3D Pill */}
        {showViewportToolbar ? (
          <div className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border p-0.5 shadow-sm backdrop-blur-md ${pillSurface}`}>
            <button
              type="button"
              onClick={() => {
                soundEngine.playToggle(!isExplodeOpen && explode < 0.05);
                handleToggleExplode();
              }}
              aria-label="Explode Hardware Layers"
              aria-pressed={isExplodeOpen || explode > 0.02}
              className={`flex items-center justify-center rounded-lg px-1.5 py-1 font-mono-tech text-[10px] font-semibold transition ${
                isExplodeOpen || explode > 0.02
                  ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playToggle(!isDark);
                setIsDark((d) => !d);
              }}
              aria-label={isDark ? 'Switch to Light Studio Theme' : 'Switch to Dark Studio Theme'}
              aria-pressed={isDark}
              className={`flex items-center justify-center rounded-lg px-1.5 py-1 transition ${
                isDark ? 'bg-amber-400/20 text-amber-300' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleMobileFullscreen}
              aria-label={isSheetDockedFullscreen ? 'Exit Full-Screen 3D' : 'Expand Full-Screen 3D'}
              title={isSheetDockedFullscreen ? 'Exit Full-Screen 3D' : 'Full-Screen 3D'}
              className={`flex items-center justify-center rounded-lg px-1.5 py-1 transition ${
                isSheetDockedFullscreen
                  ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              {isSheetDockedFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ) : (
          <div className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border p-0.5 shadow-sm backdrop-blur-md ${pillSurface}`}>
            <button
              type="button"
              onClick={() => {
                soundEngine.playToggle(!isDark);
                setIsDark((d) => !d);
              }}
              aria-label={isDark ? 'Switch to Light Studio Theme' : 'Switch to Dark Studio Theme'}
              className={`flex items-center justify-center rounded-lg px-1.5 py-1 transition ${
                isDark ? 'bg-amber-400/20 text-amber-300' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            {isRevealMode && (
              <button
                type="button"
                onClick={handleToggleMobileFullscreen}
                aria-label={isSheetDockedFullscreen ? 'Restore Closest Match Sheet' : 'Full-Screen 3D'}
                title={isSheetDockedFullscreen ? 'Restore Closest Match Sheet' : 'Full-Screen 3D'}
                className={`flex items-center justify-center rounded-lg px-1.5 py-1 transition ${
                  isSheetDockedFullscreen
                    ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'opacity-80 hover:opacity-100'
                }`}
              >
                {isSheetDockedFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        )}

        {/* Match % Pill — opens the exact same draggable/minimisable Closest Match sheet every time! */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playModeSwitch();
            handleOpenClosestMatch();
          }}
          aria-label="Find Closest Real-World Smartphone Match"
          className={`pointer-events-auto flex shrink-0 items-center justify-center gap-0.5 rounded-xl border px-2 py-1.5 font-mono-tech text-[10px] font-bold text-[#0f62fe] shadow-sm backdrop-blur-md transition active:scale-95 dark:text-sky-300 ${pillSurface}`}
        >
          <Smartphone className="h-3 w-3 shrink-0" />
          <span>{topMatch.matchPercent}%</span>
        </button>

        {/* Overflow ⋯ Pill */}
        <div ref={moreMenuMobileRef} className="pointer-events-auto relative shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playDropdown(!isMoreMenuOpen);
              setIsMoreMenuOpen((o) => !o);
            }}
            aria-label="More Tools & Actions"
            aria-expanded={isMoreMenuOpen}
            className={`flex items-center justify-center rounded-xl border p-1.5 shadow-sm backdrop-blur-md transition ${pillSurface}`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
          {isMoreMenuOpen && renderMoreMenuDropdown()}
        </div>
      </div>
    );
  };

  // Slim Vertical Explode Slider docked cleanly on the right edge of the mobile 3D stage (md:hidden)
  const renderMobileVerticalExplodeSlider = () => {
    if (!showViewportToolbar || !isExplodeOpen) return null;
    const isDarkStage = isDark && renderMode === 'realistic';
    const pillSurface = isDarkStage
      ? 'border-slate-700/80 bg-[#101723]/80'
      : 'border-white/70 bg-white/82 dark:border-slate-700/80 dark:bg-[#101723]/82';

    return (
      <div
        className={`absolute right-2 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-full border py-2 shadow-lg backdrop-blur-md transition-[top] duration-300 md:hidden ${
          isMobile3DFullscreen ? 'top-[46%]' : 'top-[28%]'
        } ${pillSurface}`}
      >
        <span className="font-mono-tech text-[9px] font-bold leading-none text-[#0f62fe] dark:text-sky-400">
          {Math.round(explode * 100)}%
        </span>
        <div className="flex h-32 w-7 items-center justify-center">
          <input
            type="range"
            aria-label="Explode Distance"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => {
              soundEngine.playSliderTick();
              setExplode(parseFloat(e.target.value));
            }}
            onPointerUp={handleExplodeSliderRelease}
            onMouseUp={handleExplodeSliderRelease}
            onTouchEnd={handleExplodeSliderRelease}
            onKeyUp={handleExplodeSliderRelease}
            className="tech-slider-vertical"
          />
        </div>
      </div>
    );
  };

  // Draggable Spec Pillbox + Tiny Grey Up/Down Chevron attached directly above the mobile sheet top edge (moves 1:1 with sheet!)
  const renderAttachedMobilePillHandle = (
    collapsed: boolean,
    onPointerDown: (e: React.PointerEvent) => void,
    didDragRef: React.MutableRefObject<boolean>
  ) => {
    const isDarkStage = isDark && renderMode === 'realistic';
    const pillSurface = isDarkStage
      ? 'border-slate-700/80 bg-[#101723]/82 text-slate-100'
      : 'border-white/75 bg-white/85 text-slate-800 dark:border-slate-700/80 dark:bg-[#101723]/84 dark:text-slate-100';

    return (
      <div
        onPointerDown={onPointerDown}
        className="pointer-events-auto absolute bottom-full inset-x-0 flex cursor-grab touch-none select-none flex-col items-center pt-5 pb-1.5 active:cursor-grabbing md:hidden"
      >
        {collapsed ? (
          <ChevronUp className="mb-0.5 h-3 w-3 text-slate-400/90 dark:text-slate-500" />
        ) : (
          <ChevronDown className="mb-0.5 h-3 w-3 text-slate-400/90 dark:text-slate-500" />
        )}
        <button
          type="button"
          onClick={() => {
            if (didDragRef.current) return;
            soundEngine.playDropdown(true);
            setIsMobileSpecsOpen(true);
          }}
          aria-label="Open Full Engineering Readout or drag to resize menu"
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono-tech text-[10px] leading-tight shadow-sm backdrop-blur-md transition active:scale-95 ${pillSurface}`}
        >
          <span className="font-bold text-slate-900 dark:text-white">
            {formatRetail(computed.estimatedRetailUsd)}
          </span>
          <span className="opacity-35">·</span>
          <span
            className={`font-semibold ${
              computed.bodyThicknessMm > 13
                ? 'font-bold text-rose-600 dark:text-rose-400'
                : computed.bodyThicknessMm > 10
                  ? 'font-bold text-orange-500 dark:text-orange-400'
                  : 'opacity-85'
            }`}
          >
            {computed.bodyThicknessMm}mm
          </span>
          <span className="opacity-35">·</span>
          <span
            className={`font-semibold ${
              computed.totalWeightG > 250
                ? 'font-bold text-rose-600 dark:text-rose-400'
                : computed.totalWeightG > 225
                  ? 'font-bold text-orange-500 dark:text-orange-400'
                  : 'opacity-85'
            }`}
          >
            {computed.totalWeightG}g
          </span>
          {!computed.isFeasible && (
            <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-rose-500/20 px-1.5 py-0.2 text-[9.5px] font-bold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-2.5 w-2.5" />
              <span>{errorWarningCount}</span>
            </span>
          )}
        </button>
      </div>
    );
  };

  // Tablet / Landscape floating Specs pill (md..lg where 3rd desktop column is hidden)
  const renderTabletSpecsButton = () => (
    <button
      type="button"
      onClick={() => {
        soundEngine.playDropdown(true);
        setIsMobileSpecsOpen(true);
      }}
      className="absolute top-2.5 right-2.5 z-20 hidden items-center gap-2 rounded-full border border-slate-300/90 bg-white/92 px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-slate-800 shadow-md backdrop-blur-md transition hover:border-[#0f62fe] md:flex lg:hidden dark:border-slate-700 dark:bg-[#111822]/92 dark:text-slate-100"
    >
      <span className="font-bold">{formatRetail(computed.estimatedRetailUsd)}</span>
      <span className="text-slate-300 dark:text-slate-600">·</span>
      <span
        className={
          computed.totalWeightG > 250
            ? 'font-bold text-rose-600 dark:text-rose-400'
            : computed.totalWeightG > 225
              ? 'font-bold text-orange-500 dark:text-orange-400'
              : ''
        }
      >
        {computed.totalWeightG}g
      </span>
      <span className="text-slate-300 dark:text-slate-600">·</span>
      {computed.isFeasible ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
      )}
      <span className="text-[#0f62fe] dark:text-sky-400">Specs</span>
      <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
    </button>
  );

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#f6f5f0] text-[#14171a] dark:bg-[#0e1318] dark:text-slate-100">
      {/* === MOBILE FLOATING TOP BAR OVER 3D STAGE (< md ONLY) === */}
      {renderMobileFloatingTopBar()}

      {/* === DESKTOP & TABLET TOP HEADER (md+ ONLY — hidden on Welcome screen until user starts!) === */}
      {!isWelcomeScreen && (
      <header className="z-30 hidden h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 bg-white/95 px-3 backdrop-blur-md md:flex dark:border-slate-800 dark:bg-[#10161e]/95">
        {/* Left: Brand + Desktop/Tablet Build/Sandbox + Mobile Merged CAD/Studio */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0f62fe] text-white shadow-xs sm:h-7.5 sm:w-7.5 dark:bg-sky-500 dark:text-slate-950">
              <DraftingCompass className="h-4 w-4" />
            </div>
            <div className={`${showViewportToolbar ? 'hidden sm:flex' : 'flex'} items-center gap-1.5`}>
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                PhoneCAD
              </span>
              <span className="hidden rounded border border-slate-200 bg-slate-100 px-1 py-0.2 font-mono-tech text-[9px] font-semibold text-slate-600 2xl:inline dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300">
                REV 3.0
              </span>
            </div>
          </div>

          {/* Build / Sandbox Switcher (Desktop & Tablet md+ only — mobile guides through Build -> Tweak in Sandbox!) */}
          <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 md:flex dark:border-slate-700 dark:bg-slate-900">
            <button
              onClick={() => handleHeaderModeSwitch('build')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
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
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                mode === 'sandbox'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Sandbox</span>
            </button>
          </div>

          {/* Merged Mobile/Tablet CAD | Studio Toggle right inside Top Bar (< lg) */}
          {showViewportToolbar && (
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 lg:hidden dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => handleRenderModeChange('cad')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  renderMode === 'cad'
                    ? 'bg-[#0f62fe] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Box className="h-3 w-3" />
                <span>CAD</span>
              </button>
              <button
                type="button"
                onClick={() => handleRenderModeChange('realistic')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  renderMode === 'realistic'
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Studio</span>
              </button>
              {isHybridUnlocked && (
                <button
                  type="button"
                  onClick={handleToggleHybridOverlay}
                  aria-label="Toggle Hybrid CAD/Studio Overlay"
                  aria-pressed={isHybridOverlay}
                  title="Secret Hybrid CAD / Studio Overlay"
                  className={`ml-0.5 flex items-center justify-center rounded-md px-1.5 py-1 transition ${
                    isHybridOverlay
                      ? 'bg-gradient-to-tr from-[#0f62fe] via-sky-400 to-violet-500 text-white shadow-[0_0_10px_rgba(56,189,248,0.65)]'
                      : 'text-sky-600/80 hover:bg-sky-500/10 hover:text-sky-600 dark:text-sky-400/80 dark:hover:text-sky-300'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {/* Tablet-Only Camera View Dropdown (md..lg; hidden on mobile < md!) */}
          {showViewportToolbar && (
            <div ref={viewMenuMobileRef} className="relative hidden md:block lg:hidden">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(!isViewMenuOpen);
                  setIsViewMenuOpen((o) => !o);
                }}
                aria-expanded={isViewMenuOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-1 rounded-lg bg-[#0f62fe] px-2 py-1 font-mono-tech text-[11px] font-semibold text-white transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950"
              >
                <Video className="h-3.5 w-3.5" />
                <span>{currentViewOption.label}</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-150 ${isViewMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isViewMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Camera View Position"
                  className="absolute top-full left-0 z-50 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white/98 p-1.5 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#111824]/98 dark:text-slate-100"
                >
                  {VIEW_PRESET_OPTIONS.map((opt) => {
                    const active = cameraPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          soundEngine.playModeSwitch();
                          handleCameraPreset(opt.id);
                          setIsViewMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                          active
                            ? 'bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                          <div className="font-mono-tech text-[10px] text-slate-400">{opt.sub}</div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center (Desktop lg+): CAD/Studio + Merged Viewport Controls */}
        {showViewportToolbar && (
          <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                onClick={() => handleRenderModeChange('cad')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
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
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                  renderMode === 'realistic'
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Studio</span>
              </button>
              {isHybridUnlocked && (
                <button
                  type="button"
                  onClick={handleToggleHybridOverlay}
                  aria-label="Toggle Hybrid CAD/Studio Overlay"
                  aria-pressed={isHybridOverlay}
                  title="Secret Hybrid CAD / Studio Overlay"
                  className={`ml-0.5 flex items-center justify-center rounded-md px-1.5 py-1 transition ${
                    isHybridOverlay
                      ? 'bg-gradient-to-tr from-[#0f62fe] via-sky-400 to-violet-500 text-white shadow-[0_0_12px_rgba(56,189,248,0.65)]'
                      : 'text-sky-600/80 hover:bg-sky-500/10 hover:text-sky-600 dark:text-sky-400/80 dark:hover:text-sky-300'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {renderViewportControls(viewMenuDesktopRef, false)}
          </div>
        )}

        {/* Right Utility Actions (Merged Mobile/Tablet 3D actions + Desktop utility icons) */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Mobile & Tablet (< lg) Merged Explode + Theme + Full-Screen 3D */}
          {showViewportToolbar && (
            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/85 p-0.5 lg:hidden dark:border-slate-700 dark:bg-slate-900">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playToggle(!isExplodeOpen && explode < 0.05);
                    handleToggleExplode();
                  }}
                  aria-label="Explode Hardware Layers"
                  aria-pressed={isExplodeOpen || explode > 0.02}
                  className={`flex items-center gap-1 rounded-md px-1.5 py-1 font-mono-tech text-[10.5px] font-semibold transition ${
                    isExplodeOpen || explode > 0.02
                      ? 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  {(isExplodeOpen || explode > 0.02) && (
                    <span>{Math.round(explode * 100)}%</span>
                  )}
                </button>

                {isExplodeOpen && (
                  <div className="absolute top-full right-0 z-50 mt-2 w-44 rounded-xl border border-slate-200 bg-white/96 px-3 py-2 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-[#111824]/96 dark:text-slate-100">
                    <input
                      type="range"
                      aria-label="Explode Distance"
                      min={0}
                      max={1}
                      step={0.01}
                      value={explode}
                      onChange={(e) => {
                        soundEngine.playSliderTick();
                        setExplode(parseFloat(e.target.value));
                      }}
                      onPointerUp={handleExplodeSliderRelease}
                      onMouseUp={handleExplodeSliderRelease}
                      onTouchEnd={handleExplodeSliderRelease}
                      onKeyUp={handleExplodeSliderRelease}
                      className="tech-slider w-full"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playToggle(!isDark);
                  setIsDark((d) => !d);
                }}
                aria-label={isDark ? 'Switch to Light Studio Theme' : 'Switch to Dark Studio Theme'}
                aria-pressed={isDark}
                className={`rounded-md p-1 transition ${
                  isDark
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playModeSwitch();
                  setIsMobile3DFullscreen((f) => !f);
                }}
                aria-label={isMobile3DFullscreen ? 'Exit Full-Screen 3D' : 'Expand Full-Screen 3D'}
                title={isMobile3DFullscreen ? 'Return to Split View' : 'Full-Screen 3D View'}
                className={`flex items-center gap-1 rounded-md px-1.5 py-1 font-mono-tech text-[10.5px] font-semibold transition md:hidden ${
                  isMobile3DFullscreen
                    ? 'bg-[#0f62fe] px-2 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {isMobile3DFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Done</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}

          {!showViewportToolbar && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playToggle(!isDark);
                setIsDark((d) => !d);
              }}
              title={
                isDark
                  ? 'Switch to Light Theme (Tech Cool Studio)'
                  : 'Switch to Dark Theme (Dramatic Rim Studio)'
              }
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0f62fe] dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playModeSwitch();
              handleOpenClosestMatch();
            }}
            title="Find Closest Real-World Smartphone Match"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] sm:px-2 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            <Smartphone className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <span className="hidden 2xl:inline">Closest Phone</span>
            <span className="rounded bg-[#0f62fe]/10 px-1 py-0.2 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300">
              {topMatch.matchPercent}%
            </span>
          </button>

          {/* Desktop Utility Buttons (lg+) */}
          <button
            onClick={() => {
              soundEngine.playDropdown(true);
              setIsGuideOpen(true);
            }}
            title="Open PhoneCAD Interactive Guide & Shortcuts"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <span className="hidden 2xl:inline">Guide</span>
          </button>

          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo Last Component Change (Ctrl+Z)"
            className={`hidden rounded-lg border border-slate-200 bg-white p-1.5 transition lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 ${
              history.length === 0
                ? 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => {
              soundEngine.playSelect();
              cycleCurrency();
            }}
            title={`Currency: ${currencyMeta.label} (Click to switch £ / € / $)`}
            className="hidden items-center justify-center rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono-tech text-xs font-bold text-slate-700 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            {currencyMeta.symbol}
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
            className="hidden rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>

          <button
            onClick={() => {
              soundEngine.playDropdown(true);
              setIsSavedPhonesOpen(true);
            }}
            title="Saved Phones"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0f62fe] hover:text-[#0f62fe] lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            {savedPhones.length > 0 && (
              <span className="font-mono-tech text-[10px] font-bold">{savedPhones.length}</span>
            )}
          </button>

          <button
            onClick={() => handleShareCurrentLink()}
            title="Copy Shareable Phone Link"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {sharedLinkCopied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            onClick={handleCopySpec}
            title="Copy Spec Sheet to Clipboard"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copiedSpec ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            onClick={() => {
              setHistory((h) => [...h.slice(-29), config]);
              setConfig(createDefaultConfig());
              setSelectedPartId(null);
              soundEngine.playUndo();
            }}
            title="Reset to Default Build"
            className="hidden rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* Tablet (md..lg) Overflow ⋯ Menu */}
          <div ref={moreMenuRef} className="relative lg:hidden">
            <button
              type="button"
              onClick={() => {
                soundEngine.playDropdown(!isMoreMenuOpen);
                setIsMoreMenuOpen((o) => !o);
              }}
              aria-label="More Tools & Actions"
              aria-expanded={isMoreMenuOpen}
              className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 shadow-2xs transition hover:border-[#0f62fe] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {isMoreMenuOpen && renderMoreMenuDropdown()}
          </div>
        </div>
      </header>
      )}

      {/* === MAIN WORKSPACE: 55:45 MOBILE SPLIT / TABLET 2-COL / DESKTOP === */}
      {mode === 'build' ? (
        <main
          className={`relative min-h-0 min-w-0 flex-1 overflow-hidden ${
            buildPhase === 'steps'
              ? 'block md:grid md:grid-cols-[340px_minmax(0,1fr)] lg:grid-cols-[365px_minmax(0,1fr)] xl:grid-cols-[395px_minmax(0,1fr)]'
              : 'grid grid-cols-1'
          }`}
        >
          {/* Interactive 3D Stage (Full-height on mobile with zero-resize camera viewOffset so sheet drags 1:1 at 60fps!) */}
          <section
            className={`relative h-full w-full min-h-0 min-w-0 overflow-hidden ${
              buildPhase === 'steps' ? 'md:order-2' : ''
            }`}
          >
            <PhoneViewport3D
              config={config}
              computed={computed}
              renderMode={renderMode}
              isHybridOverlay={isHybridOverlay}
              isDark={isDark}
              explode={explode}
              xray={xray}
              showDimensions={showDimensions}
              autoRotate={autoRotate}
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
              isCompactViewport={isCompactSplitViewport}
              mobileBottomInsetPx={mobileBottomInsetPx}
              flourishTrigger={flourishTrigger}
              isMobileGpu={isMobileGpu}
              exportTriggerRef={viewportExportRef}
              onSnapshotSaved={handleSnapshotSaved}
              onExplodeChange={setExplode}
              onXrayChange={setXray}
              onSelectPart={(id) => {
                if (id) soundEngine.playSelect();
                setSelectedPartId(id);
              }}
              onHoverPart={setHoveredPartId}
              onColorwayChange={(id) =>
                handleUpdateConfig({ colorwayId: id, customBackHex: null, customFrameHex: null })
              }
              onJumpToTab={setActiveTab}
              onDoubleTapFlip={handleDoubleTapFlip}
            />

            {buildPhase === 'steps' && renderMobileVerticalExplodeSlider()}
            {buildPhase === 'steps' && renderTabletSpecsButton()}

            {buildPhase === 'start' && (
              <BuildStartOverlay
                hasStartedBefore={hasStartedBuild}
                savedCount={savedPhones.length}
                onStartFresh={handleStartFreshBuild}
                onResumeBuild={handleResumeBuild}
                onOpenSavedPhones={() => setIsSavedPhonesOpen(true)}
                onOpenGuide={() => setIsGuideOpen(true)}
              />
            )}

            {buildPhase === 'scanning' && (
              <BuildScannerOverlay
                config={config}
                computed={computed}
                durationMs={matchScanCount <= 1 ? 1550 : 1050}
                onComplete={handleScanComplete}
              />
            )}
          </section>

          {/* Guided Step Wizard (1:1 Live-Draggable Bottom Sheet on Mobile, Left Column on Tablet/Desktop) */}
          {buildPhase === 'steps' && (
            <div
              style={
                isPhonePortrait
                  ? {
                      height: `${configExpandedPx}px`,
                      transform: `translateY(${configSheetDrag.currentTranslateY}px)`,
                    }
                  : undefined
              }
              className={`safe-bottom absolute inset-x-0 bottom-0 z-20 min-h-0 min-w-0 md:static md:z-auto md:order-1 md:h-auto md:transform-none md:pb-0 ${
                configSheetDrag.isDragging
                  ? 'transition-none'
                  : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              {renderAttachedMobilePillHandle(
                isMobile3DFullscreen,
                configSheetDrag.onPointerDown,
                configSheetDrag.didDragRef
              )}
              <div className="h-full w-full overflow-hidden border-t border-slate-200/90 md:border-t-0 dark:border-slate-800">
                <GuidedBuilderPanel
                  stepIndex={buildStep}
                  config={config}
                  computed={computed}
                  isMobileCollapsed={isMobile3DFullscreen}
                  onSetMobileCollapsed={handleSetMobileSheetCollapsed}
                  onHeaderPointerDown={configSheetDrag.onPointerDown}
                  didDragRef={configSheetDrag.didDragRef}
                  onSelectStep={handleSelectBuildStep}
                  onUpdateConfig={handleUpdateConfig}
                  onFinishBuild={handleFinishBuild}
                  onBackToStart={() => {
                    setBuildPhase('start');
                    setIsMobile3DFullscreen(false);
                    setRenderMode('realistic');
                    setXray(0);
                    setExplode(0);
                    setShowDimensions(false);
                    setCameraPreset('iso-rear');
                    setPresetTick((t) => t + 1);
                  }}
                />
              </div>
            </div>
          )}

          {/* Unified 1:1 Live-Draggable Closest Match Sheet (Works identically on 1st & all successive attempts!) */}
          {buildPhase === 'reveal' && (
            <div
              style={
                isPhonePortrait
                  ? {
                      height: `${revealExpandedPx}px`,
                      transform: `translateY(${revealSheetDrag.currentTranslateY}px)`,
                    }
                  : undefined
              }
              className={`safe-bottom pointer-events-auto absolute inset-x-0 bottom-0 z-20 md:inset-y-3 md:right-3 md:left-auto md:h-auto md:w-[440px] md:transform-none md:pb-0 lg:w-[510px] xl:w-[540px] ${
                revealSheetDrag.isDragging
                  ? 'transition-none'
                  : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              {renderAttachedMobilePillHandle(
                isRevealCollapsed,
                revealSheetDrag.onPointerDown,
                revealSheetDrag.didDragRef
              )}
              <div className="h-full w-full overflow-hidden rounded-t-3xl shadow-2xl md:rounded-2xl">
                <BuildRevealOverlay
                  config={config}
                  computed={computed}
                  isCollapsed={isRevealCollapsed}
                  onSetCollapsed={handleSetRevealCollapsed}
                  onHeaderPointerDown={revealSheetDrag.onPointerDown}
                  didDragRef={revealSheetDrag.didDragRef}
                  savedCount={savedPhones.length}
                  onSavePhone={handleSaveCurrentPhone}
                  onOpenSavedPhones={() => setIsSavedPhonesOpen(true)}
                  onTweakInSandbox={handleTweakInSandbox}
                  onBuildAnother={handleStartFreshBuild}
                  onEditSteps={() => {
                    setIsRevealCollapsed(false);
                    if (matchReturnMode === 'sandbox') {
                      setMode('sandbox');
                      setBuildPhase('steps');
                    } else {
                      setBuildPhase('steps');
                      applyBuildStepFraming(buildStep);
                    }
                  }}
                  onExportPng={() => viewportExportRef.current?.()}
                />
              </div>
            </div>
          )}
        </main>
      ) : (
        <main className="relative block min-h-0 min-w-0 flex-1 overflow-hidden md:grid md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[315px_minmax(0,1fr)_305px] xl:grid-cols-[335px_minmax(0,1fr)_320px]">
          {/* Interactive 3D CAD / Studio Viewport (Full-height on mobile with zero-resize camera viewOffset!) */}
          <section className="relative h-full w-full min-h-0 min-w-0 overflow-hidden md:order-2">
            <PhoneViewport3D
              config={config}
              computed={computed}
              renderMode={renderMode}
              isHybridOverlay={isHybridOverlay}
              isDark={isDark}
              explode={explode}
              xray={xray}
              showDimensions={showDimensions}
              autoRotate={autoRotate}
              cameraPreset={cameraPreset}
              presetTick={presetTick}
              selectedPartId={selectedPartId}
              hoveredPartId={hoveredPartId}
              isCompactViewport={isCompactSplitViewport}
              mobileBottomInsetPx={mobileBottomInsetPx}
              flourishTrigger={flourishTrigger}
              isMobileGpu={isMobileGpu}
              exportTriggerRef={viewportExportRef}
              onSnapshotSaved={handleSnapshotSaved}
              onExplodeChange={setExplode}
              onXrayChange={setXray}
              onSelectPart={(id) => {
                if (id) soundEngine.playSelect();
                setSelectedPartId(id);
              }}
              onHoverPart={setHoveredPartId}
              onColorwayChange={(id) =>
                handleUpdateConfig({ colorwayId: id, customBackHex: null, customFrameHex: null })
              }
              onJumpToTab={setActiveTab}
              onDoubleTapFlip={handleDoubleTapFlip}
            />

            {renderMobileVerticalExplodeSlider()}
            {renderTabletSpecsButton()}
          </section>

          {/* Hardware Configurator (1:1 Live-Draggable Bottom Sheet on Mobile, Left on Tablet/Desktop) */}
          <div
            style={
              isPhonePortrait
                ? {
                    height: `${configExpandedPx}px`,
                    transform: `translateY(${configSheetDrag.currentTranslateY}px)`,
                  }
                : undefined
            }
            className={`safe-bottom absolute inset-x-0 bottom-0 z-20 min-h-0 min-w-0 md:static md:z-auto md:order-1 md:h-auto md:transform-none md:pb-0 ${
              configSheetDrag.isDragging
                ? 'transition-none'
                : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            }`}
          >
            {renderAttachedMobilePillHandle(
              isMobile3DFullscreen,
              configSheetDrag.onPointerDown,
              configSheetDrag.didDragRef
            )}
            <div className="h-full w-full overflow-hidden border-t border-slate-200/90 md:border-t-0 dark:border-slate-800">
              <ConfiguratorPanel
                config={config}
                computed={computed}
                activeTab={activeTab}
                isMobileCollapsed={isMobile3DFullscreen}
                onSetMobileCollapsed={handleSetMobileSheetCollapsed}
                onHeaderPointerDown={configSheetDrag.onPointerDown}
                didDragRef={configSheetDrag.didDragRef}
                onTabChange={(t) => {
                  soundEngine.playDropdown(true);
                  setActiveTab(t);
                }}
                onUpdateConfig={handleUpdateConfig}
                onApplyPreset={handleApplyPreset}
                onFindClosestMatch={() => handleOpenClosestMatch('sandbox')}
              />
            </div>
          </div>

          {/* Right: Engineering Telemetry (Desktop lg+ column) */}
          <div className="hidden min-h-0 lg:order-3 lg:block">
            <EngineeringDashboard
              config={config}
              computed={computed}
              onOpenMatcher={() => {
                soundEngine.playModeSwitch();
                handleOpenClosestMatch('sandbox');
              }}
            />
          </div>
        </main>
      )}

      {/* === MOBILE / TABLET SLIDE-UP ENGINEERING SPECS & RADAR DRAWER (< lg) === */}
      {isMobileSpecsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Engineering Readout & Radar Specs"
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setIsMobileSpecsOpen(false)}
        >
          <div
            className="safe-bottom relative flex h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#10161e]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="h-1 w-8 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Live Telemetry &amp; Radar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileSpecsOpen(false)}
                aria-label="Close Engineering Readout"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <EngineeringDashboard
                config={config}
                computed={computed}
                hideHeader
                onOpenMatcher={() => {
                  setIsMobileSpecsOpen(false);
                  soundEngine.playModeSwitch();
                  handleOpenClosestMatch();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* === CLOSEST REAL PHONE MODAL === */}
      <ClosestPhoneModal
        isOpen={isMatcherOpen}
        onClose={() => setIsMatcherOpen(false)}
        config={config}
        computed={computed}
        onSavePhone={() => handleSaveCurrentPhone()}
      />

      {/* === SAVED PHONES GARAGE MODAL === */}
      <SavedPhonesModal
        isOpen={isSavedPhonesOpen}
        onClose={() => setIsSavedPhonesOpen(false)}
        savedPhones={savedPhones}
        onLoadPhone={handleLoadSavedPhone}
        onDeletePhone={handleDeleteSavedPhone}
        onSaveCurrent={
          mode === 'sandbox' || buildPhase !== 'start'
            ? () => handleSaveCurrentPhone()
            : undefined
        }
      />

      {/* === SECRET HYBRID CAD/STUDIO UNLOCKED TOAST === */}
      {secretUnlockToast && (
        <div className="pointer-events-auto fixed top-14 left-1/2 z-50 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-sky-400/50 bg-gradient-to-r from-slate-900/95 via-[#0c1c36]/95 to-indigo-950/95 px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_10px_30px_rgba(15,98,254,0.45)] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="truncate">Secret Unlocked: Hybrid CAD / Studio</span>
          <button
            type="button"
            onClick={() => setSecretUnlockToast(false)}
            aria-label="Dismiss secret unlocked notice"
            className="shrink-0 rounded-full p-0.5 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* === SHARED LINK LOADED TOAST BANNER === */}
      {sharedBannerName && (
        <div className="pointer-events-auto fixed top-14 left-1/2 z-40 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-[#0f62fe]/35 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur-md dark:border-sky-400/35 dark:bg-[#111824]/95 dark:text-slate-100">
          <Share2 className="h-3.5 w-3.5 shrink-0 text-[#0f62fe] dark:text-sky-400" />
          <span className="truncate">Viewing shared build: {sharedBannerName}</span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              handleSaveCurrentPhone(sharedBannerName);
              setSharedBannerName(null);
            }}
            className="shrink-0 rounded-full bg-[#0f62fe] px-2.5 py-0.5 text-[10.5px] font-bold text-white transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setSharedBannerName(null)}
            aria-label="Dismiss shared build banner"
            className="shrink-0 rounded-full p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* === INTERACTIVE TUTORIAL / GUIDE MODAL === */}
      <TutorialModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}

export default App;
