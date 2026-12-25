import React, { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  Bookmark,
  Camera,
  Check,
  Cpu,
  Diff,
  DollarSign,
  ExternalLink,
  Layers,
  Radar,
  RotateCcw,
  Scale,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { DISPLAY_SIZES, findById } from '../data/components';
import {
  REAL_PHONES,
  estimateRealPhoneScores,
  findClosestRealPhones,
  getAmazonUkBuyUrl,
} from '../data/realPhones';
import { ComputedPhone, PhoneConfig } from '../types';
import { useCurrency } from '../utils/currency';
import { copyOrShareBuildLink, generateDefaultPhoneName } from '../utils/savedPhones';
import { soundEngine } from '../utils/soundEngine';
import { useSheetDrag } from '../utils/useSheetDrag';
import { RadarScoreChart } from './RadarScoreChart';

interface BuildScannerOverlayProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  onComplete: () => void;
}

const SCAN_DURATION_MS = 1850;

export const BuildScannerOverlay: React.FC<BuildScannerOverlayProps> = ({
  config,
  computed,
  onComplete,
}) => {
  const { formatRetail } = useCurrency();
  const [progress, setProgress] = useState(0);
  const [scanIndex, setScanIndex] = useState(0);

  useEffect(() => {
    let start: number | null = null;
    let rafId = 0;
    let lastTickStep = -1;
    let finished = false;

    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start);
      const pct = Math.min(1, elapsed / SCAN_DURATION_MS);
      setProgress(pct);

      const phoneStep = Math.max(0, Math.floor(elapsed / 70));
      setScanIndex(phoneStep % Math.max(1, REAL_PHONES.length));

      // Subtle rising audio blips across the scan
      const audioStep = Math.floor(pct * 6);
      if (audioStep > lastTickStep && audioStep < 6) {
        lastTickStep = audioStep;
        soundEngine.playScanTick(pct);
      }

      if (pct < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        soundEngine.playReveal();
        onComplete();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const stageIndex = progress < 0.34 ? 0 : progress < 0.72 ? 1 : 2;
  const safeScanIdx =
    REAL_PHONES.length > 0
      ? ((scanIndex % REAL_PHONES.length) + REAL_PHONES.length) % REAL_PHONES.length
      : 0;
  const scannedPhone = REAL_PHONES[safeScanIdx] ?? REAL_PHONES[0];
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);

  const stages = [
    {
      label: 'Measuring chassis geometry & optical stack',
      meta: `${computed.bodyHeightMm} × ${computed.bodyWidthMm} × ${computed.bodyThicknessMm} mm · ${computed.totalWeightG}g`,
    },
    {
      label: `Scanning ${REAL_PHONES.length} real-world smartphones`,
      meta: scannedPhone
        ? `Comparing against ${scannedPhone.brand} ${scannedPhone.name}…`
        : 'Scanning smartphone database…',
    },
    {
      label: 'Computing spec similarity & price delta',
      meta: `${displaySize.inches}" · ${config.targetBatteryMah.toLocaleString()} mAh · ~${formatRetail(computed.estimatedRetailUsd)}`,
    },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
      <div className="pointer-events-none absolute inset-0 bg-slate-950/28 backdrop-blur-[2px]" />

      <div className="pointer-events-auto relative w-full max-w-md rounded-3xl border border-white/60 bg-white/88 p-6 shadow-2xl backdrop-blur-xl dark:border-sky-500/30 dark:bg-[#0e1622]/90">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
            <Radar className="h-5 w-5 animate-spin" style={{ animationDuration: '2.2s' }} />
            <span className="absolute inset-0 animate-ping rounded-2xl bg-[#0f62fe]/15 dark:bg-sky-400/15" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#0f62fe] dark:text-sky-400">
              Hardware Benchmark Engine
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Finding Your Closest Match…
            </h2>
          </div>
          <div className="font-mono-tech text-lg font-bold text-[#0f62fe] dark:text-sky-400">
            {Math.round(progress * 100)}%
          </div>
        </div>

        {/* Animated Progress Track */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0f62fe] via-sky-500 to-cyan-400 transition-[width] duration-75"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        {/* Live 3-Step Telemetry Readout */}
        <div className="mt-4 space-y-2">
          {stages.map((st, idx) => {
            const done = idx < stageIndex;
            const active = idx === stageIndex;
            return (
              <div
                key={st.label}
                className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 transition-all ${
                  active
                    ? 'border-[#0f62fe]/35 bg-[#0f62fe]/[0.06] dark:border-sky-400/35 dark:bg-sky-500/10'
                    : done
                      ? 'border-emerald-500/25 bg-emerald-500/[0.05] dark:border-emerald-500/20'
                      : 'border-transparent opacity-45'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-[#0f62fe] text-white dark:bg-sky-400 dark:text-slate-950'
                        : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  {done ? (
                    <Check className="h-2.5 w-2.5" />
                  ) : (
                    <Cpu className="h-2.5 w-2.5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {st.label}
                  </div>
                  {(active || done) && (
                    <div className="truncate font-mono-tech text-[10.5px] text-slate-500 dark:text-slate-400">
                      {st.meta}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export type RevealSheetState = 'expanded' | 'half' | 'collapsed';

interface BuildRevealOverlayProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  sheetState?: RevealSheetState;
  onChangeSheetState?: (next: RevealSheetState) => void;
  savedCount: number;
  onSavePhone: (customName?: string) => void;
  onOpenSavedPhones: () => void;
  onTweakInSandbox: () => void;
  onBuildAnother: () => void;
  onEditSteps: () => void;
  onExportPng: () => void;
}

export const BuildRevealOverlay: React.FC<BuildRevealOverlayProps> = ({
  config,
  computed,
  sheetState = 'expanded',
  onChangeSheetState,
  savedCount,
  onSavePhone,
  onOpenSavedPhones,
  onTweakInSandbox,
  onBuildAnother,
  onEditSteps,
  onExportPng,
}) => {
  const results = useMemo(
    () => findClosestRealPhones(config, computed, 4),
    [config, computed]
  );
  const { formatRetail } = useCurrency();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pngFeedback, setPngFeedback] = useState(false);
  const [phoneName, setPhoneName] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const bodyTouchStartYRef = React.useRef<number | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const defaultNamePlaceholder = useMemo(() => generateDefaultPhoneName(config), [config]);

  const { dragOffsetY, didDragRef, onPointerDown: handleHeaderPointerDown } = useSheetDrag({
    enabled: Boolean(onChangeSheetState),
    minOffset: sheetState === 'collapsed' ? -28 : -16,
    maxOffset: sheetState === 'collapsed' ? 8 : 32,
    onRelease: (dy) => {
      if (!onChangeSheetState) return;
      if (dy > 26) {
        soundEngine.playDropdown(false);
        if (sheetState === 'expanded') {
          onChangeSheetState(dy > 130 ? 'collapsed' : 'half');
        } else if (sheetState === 'half') {
          onChangeSheetState('collapsed');
        }
      } else if (dy < -26) {
        soundEngine.playDropdown(true);
        onChangeSheetState('expanded');
      }
    },
  });

  if (results.length === 0) return null;

  const activeIndex = Math.min(selectedIndex, results.length - 1);
  const featured = results[activeIndex];
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const realPhoneScores = useMemo(
    () => estimateRealPhoneScores(featured.phone),
    [featured.phone]
  );

  const handleExport = () => {
    onExportPng();
    setPngFeedback(true);
    window.setTimeout(() => setPngFeedback(false), 1800);
  };

  const handleSave = () => {
    soundEngine.playSelect();
    onSavePhone(phoneName.trim() || defaultNamePlaceholder);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2400);
  };

  const handleShareLink = async () => {
    const res = await copyOrShareBuildLink(config, phoneName.trim() || defaultNamePlaceholder);
    if (res.shared) {
      soundEngine.playSelect();
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    }
  };

  const handleBodyTouchStart = (clientY: number) => {
    bodyTouchStartYRef.current = clientY;
  };
  const handleBodyTouchEnd = (clientY: number) => {
    if (bodyTouchStartYRef.current === null || !onChangeSheetState) return;
    const dy = clientY - bodyTouchStartYRef.current;
    bodyTouchStartYRef.current = null;
    const atTop = (scrollContainerRef.current?.scrollTop ?? 0) <= 4;
    if (dy > 44 && atTop) {
      soundEngine.playDropdown(false);
      if (sheetState === 'expanded') {
        onChangeSheetState(dy > 140 ? 'collapsed' : 'half');
      } else if (sheetState === 'half') {
        onChangeSheetState('collapsed');
      }
    } else if (dy < -44 && sheetState !== 'expanded') {
      soundEngine.playDropdown(true);
      onChangeSheetState('expanded');
    }
  };

  const isCollapsed = sheetState === 'collapsed';

  return (
    <aside
      style={dragOffsetY !== 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined}
      className="flex h-full w-full flex-col border-t border-slate-200 bg-white shadow-2xl transition-transform duration-150 md:transform-none md:border-t-0 md:border-l dark:border-slate-800 dark:bg-[#0f1621]"
    >
      {/* Docked Draggable Top Bar (remains visible at bottom when dragged down to full-screen 3D!) */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onClick={() => {
          if (didDragRef.current || !onChangeSheetState) return;
          if (isCollapsed) {
            soundEngine.playDropdown(true);
            onChangeSheetState('expanded');
          }
        }}
        className={`shrink-0 touch-none select-none border-b border-slate-200/80 bg-white px-4 pt-1.5 pb-2 md:touch-auto md:px-5 md:pt-3.5 md:pb-2.5 dark:border-slate-800 dark:bg-[#0f1621] ${
          isCollapsed ? 'cursor-pointer' : ''
        }`}
      >
        {/* Mobile Grab-Handle Pill */}
        {onChangeSheetState && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (didDragRef.current) return;
              soundEngine.playDropdown(isCollapsed);
              onChangeSheetState(
                isCollapsed ? 'expanded' : sheetState === 'expanded' ? 'half' : 'collapsed'
              );
            }}
            aria-label={
              isCollapsed
                ? 'Swipe up or tap to restore Closest Match menu'
                : 'Drag down to shrink or collapse Closest Match menu'
            }
            className="mx-auto mb-1.5 flex w-16 cursor-grab items-center justify-center py-0.5 active:cursor-grabbing md:hidden"
          >
            <span className="h-1 w-9 rounded-full bg-slate-300 dark:bg-slate-700" />
          </button>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <h2 className="shrink-0 text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
              Closest Match
            </h2>
            {isCollapsed && (
              <span className="truncate rounded-md bg-[#0f62fe]/10 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#0f62fe] md:hidden dark:bg-sky-500/20 dark:text-sky-300">
                {featured.phone.name} · {featured.matchPercent}%
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (didDragRef.current) return;
              soundEngine.playDropdown(false);
              onEditSteps();
            }}
            className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-tech text-[10.5px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            ← Edit
          </button>
        </div>
      </div>

      {/* Scrollable Reveal Content */}
      <div
        ref={scrollContainerRef}
        onTouchStart={(e) => handleBodyTouchStart(e.touches[0].clientY)}
        onTouchEnd={(e) => handleBodyTouchEnd(e.changedTouches[0].clientY)}
        className="thin-scroll flex-1 space-y-3 overflow-y-auto px-4 pt-3 pb-4 sm:space-y-3.5 sm:p-5"
      >
        {/* Featured Match Hero */}
        <div className="rounded-xl border border-[#0f62fe]/35 bg-gradient-to-br from-[#0f62fe]/[0.04] to-transparent p-3.5 sm:p-4 dark:border-sky-400/35 dark:from-sky-500/10">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-[#0f62fe] px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white dark:bg-sky-400 dark:text-slate-950">
                  {activeIndex === 0 ? '#1 Best Match' : `#${activeIndex + 1} Close Match`}
                </span>
                <span className="font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
                  {featured.phone.brand} · {featured.phone.year} · {formatRetail(featured.phone.priceUsd)}
                </span>
              </div>
              <h3 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {featured.phone.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {featured.phone.summary}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end rounded-xl border border-[#0f62fe]/25 bg-white px-2.5 py-1.5 shadow-2xs dark:border-sky-400/25 dark:bg-slate-900/80">
              <div className="font-mono-tech text-2xl font-bold leading-none text-[#0f62fe] sm:text-3xl dark:text-sky-400">
                {featured.matchPercent}%
              </div>
              <span className="mt-0.5 font-mono-tech text-[8.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Match
              </span>
            </div>
          </div>

          {/* Overlaid 5-Axis Radar Polygon Comparison + Ultra-Compact Icon Comparison Strip */}
          <div className="mt-3 rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3 dark:border-slate-800 dark:bg-[#0c121a]">
            <RadarScoreChart
              scores={computed.radarScores}
              primaryLabel="Your Design"
              compareScores={realPhoneScores}
              compareLabel={featured.phone.name}
              thermalThrottlePenalty={computed.thermalThrottlePenalty}
            />

            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
              <CompactComparePill
                icon={<Smartphone className="h-3 w-3 text-[#0f62fe] dark:text-sky-400" />}
                title="Display"
                mine={`${displaySize.inches}"`}
                theirs={`${featured.phone.screenInches}"`}
              />
              <CompactComparePill
                icon={<Layers className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />}
                title="Thickness"
                mine={`${computed.bodyThicknessMm}`}
                theirs={`${featured.phone.thicknessMm}mm`}
              />
              <CompactComparePill
                icon={<Scale className="h-3 w-3 text-slate-500 dark:text-slate-400" />}
                title="Weight"
                mine={`${computed.totalWeightG}`}
                theirs={`${featured.phone.weightG}g`}
              />
              <CompactComparePill
                icon={<BatteryCharging className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />}
                title="Battery"
                mine={`${(config.targetBatteryMah / 1000).toFixed(1)}k`}
                theirs={`${(featured.phone.batteryMah / 1000).toFixed(1)}k`}
              />
              <CompactComparePill
                icon={<DollarSign className="h-3 w-3 text-amber-500 dark:text-amber-400" />}
                title="Price"
                mine={formatRetail(computed.estimatedRetailUsd)}
                theirs={formatRetail(featured.phone.priceUsd)}
              />
            </div>
          </div>

          {/* Aligns & Differences */}
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center gap-1 font-mono-tech text-[9.5px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3" /> Aligns
              </div>
              <div className="flex flex-wrap gap-1">
                {featured.matches.map((m, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center gap-1 font-mono-tech text-[9.5px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                <Diff className="h-3 w-3" /> Differences
              </div>
              <div className="flex flex-wrap gap-1">
                {featured.differences.length > 0 ? (
                  featured.differences.map((d, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-300"
                    >
                      {d}
                    </span>
                  ))
                ) : (
                  <span className="text-[10.5px] text-slate-500">Almost an exact twin!</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Save & Share Your Custom Phone */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/85 p-3 dark:border-slate-800 dark:bg-[#131b26]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Save &amp; Share Build
            </span>
            {savedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(true);
                  onOpenSavedPhones();
                }}
                className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#0f62fe] hover:underline dark:text-sky-400"
              >
                <Bookmark className="h-3 w-3" />
                <span>Saved ({savedCount})</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={phoneName}
            onChange={(e) => setPhoneName(e.target.value)}
            maxLength={42}
            placeholder={`Name your phone (e.g. ${defaultNamePlaceholder})`}
            aria-label="Custom Phone Name"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0f62fe] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
          />

          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSave}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition active:scale-[0.99] ${
                justSaved
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-[#0f62fe] hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400'
              }`}
            >
              {justSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{justSaved ? 'Phone Saved!' : 'Save Phone'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition active:scale-[0.99] ${
                linkCopied
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-[#0f62fe]/30 bg-[#0f62fe]/10 text-[#0f62fe] hover:bg-[#0f62fe]/15 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300'
              }`}
            >
              {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{linkCopied ? 'Link Copied!' : 'Share Link'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Top 4 Runners-Up */}
        <div>
          <div className="mb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Top 4 Matches
          </div>
          <div className="grid grid-cols-2 gap-2">
            {results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.phone.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setSelectedIndex(idx);
                  }}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-[#0f62fe] bg-[#0f62fe]/[0.07] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                      : 'border-slate-200 bg-slate-50/75 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1 font-mono-tech text-[10px] text-slate-400">
                      <Smartphone className="h-3 w-3" /> #{idx + 1}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.2 font-mono-tech text-[10px] font-bold ${
                        isSelected
                          ? 'bg-[#0f62fe] text-white dark:bg-sky-400 dark:text-slate-950'
                          : 'bg-slate-900 text-white dark:bg-sky-500/20 dark:text-sky-300'
                      }`}
                    >
                      {item.matchPercent}%
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                    {item.phone.name}
                  </div>
                  <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                    {item.phone.screenInches}" · {item.phone.batteryMah}mAh · {formatRetail(item.phone.priceUsd)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Sticky Action Footer */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 bg-slate-50/90 px-3.5 py-2.5 sm:gap-2 sm:px-5 sm:py-3 dark:border-slate-800 dark:bg-[#0c121b]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playModeSwitch();
            onTweakInSandbox();
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f62fe] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Sandbox</span>
        </button>

        <a
          href={getAmazonUkBuyUrl(featured.phone)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => soundEngine.playSelect()}
          title={`Shop ${featured.phone.name} on Amazon UK`}
          className="flex items-center justify-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Buy</span>
          <ExternalLink className="h-3 w-3 opacity-75" />
        </a>

        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {pngFeedback ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Camera className="h-3.5 w-3.5" />}
          <span>{pngFeedback ? 'Saved' : 'PNG'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playUndo();
            onBuildAnother();
          }}
          className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New</span>
        </button>
      </div>
    </aside>
  );
};

const CompactComparePill: React.FC<{
  icon: React.ReactNode;
  title: string;
  mine: string;
  theirs: string;
}> = ({ icon, title, mine, theirs }) => (
  <span
    title={`${title}: Your design (${mine}) vs Match (${theirs})`}
    className="inline-flex items-center gap-1 rounded-full border border-slate-200/85 bg-slate-50/90 px-2 py-0.5 font-mono-tech text-[10px] dark:border-slate-700/80 dark:bg-slate-900/80"
  >
    {icon}
    <span className="font-bold text-slate-900 dark:text-white">{mine}</span>
    <span className="text-[9px] text-slate-400">vs</span>
    <span className="font-medium text-slate-600 dark:text-slate-300">{theirs}</span>
  </span>
);
