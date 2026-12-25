import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Cpu,
  Diff,
  ExternalLink,
  Radar,
  RotateCcw,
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
import { soundEngine } from '../utils/soundEngine';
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
      meta: `${displaySize.inches}" · ${config.targetBatteryMah.toLocaleString()} mAh · ~$${computed.estimatedRetailUsd}`,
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

interface BuildRevealOverlayProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  onTweakInSandbox: () => void;
  onBuildAnother: () => void;
  onEditSteps: () => void;
  onExportPng: () => void;
}

export const BuildRevealStageHud: React.FC<{
  computed: ComputedPhone;
  onExportPng: () => void;
}> = ({ computed, onExportPng }) => {
  const [pngFeedback, setPngFeedback] = useState(false);

  const handleExport = () => {
    onExportPng();
    setPngFeedback(true);
    window.setTimeout(() => setPngFeedback(false), 1800);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-5">
      <div className="pointer-events-auto inline-flex w-fit items-center gap-1.5 rounded-full border border-white/60 bg-white/82 px-3 py-1 font-mono-tech text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-[10.5px] dark:border-slate-700/80 dark:bg-[#101723]/84 dark:text-slate-200">
        <Sparkles className="h-3 w-3 text-[#0f62fe] sm:h-3.5 sm:w-3.5 dark:text-sky-400" />
        <span>YOUR CUSTOM DESIGN · DRAG TO ORBIT</span>
      </div>

      <div className="pointer-events-auto hidden w-fit flex-wrap items-center gap-3 rounded-2xl border border-white/65 bg-white/86 px-4 py-2.5 shadow-lg backdrop-blur-md md:flex dark:border-slate-700/85 dark:bg-[#101723]/88">
        <div>
          <div className="font-mono-tech text-[9.5px] uppercase tracking-wider text-slate-400">
            Dimensions
          </div>
          <div className="font-mono-tech text-xs font-bold text-slate-800 dark:text-slate-100">
            {computed.bodyHeightMm} × {computed.bodyWidthMm} × {computed.bodyThicknessMm} mm
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
        <div>
          <div className="font-mono-tech text-[9.5px] uppercase tracking-wider text-slate-400">
            Mass / Retail
          </div>
          <div className="font-mono-tech text-xs font-bold text-slate-800 dark:text-slate-100">
            {computed.totalWeightG}g · ~${computed.estimatedRetailUsd}
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
        <button
          type="button"
          onClick={handleExport}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono-tech text-[11px] font-semibold transition ${
            pngFeedback
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-white hover:bg-[#0f62fe] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400'
          }`}
        >
          {pngFeedback ? <Check className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
          <span>{pngFeedback ? 'Saved PNG' : 'Export PNG'}</span>
        </button>
      </div>
    </div>
  );
};

export const BuildRevealOverlay: React.FC<BuildRevealOverlayProps> = ({
  config,
  computed,
  onTweakInSandbox,
  onBuildAnother,
  onEditSteps,
  onExportPng,
}) => {
  const results = useMemo(
    () => findClosestRealPhones(config, computed, 4),
    [config, computed]
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pngFeedback, setPngFeedback] = useState(false);

  if (results.length === 0) return null;

  const activeIndex = Math.min(selectedIndex, results.length - 1);
  const featured = results[activeIndex];
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const realPhoneScores = useMemo(
    () => estimateRealPhoneScores(featured.phone),
    [featured.phone]
  );

  const weightDelta = computed.totalWeightG - featured.phone.weightG;
  const priceDelta = computed.estimatedRetailUsd - featured.phone.priceUsd;
  const batteryDelta = config.targetBatteryMah - featured.phone.batteryMah;
  const thickDelta = +(computed.bodyThicknessMm - featured.phone.thicknessMm).toFixed(1);

  const handleExport = () => {
    onExportPng();
    setPngFeedback(true);
    window.setTimeout(() => setPngFeedback(false), 1800);
  };

  return (
    <aside className="flex h-full w-full flex-col border-t border-slate-200/90 bg-white/96 shadow-xl md:border-t-0 md:border-l dark:border-slate-800 dark:bg-[#0f1621]">
        {/* Top Reveal Header */}
        <div className="flex items-center justify-between border-b border-slate-200/90 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0f62fe] text-white shadow-sm sm:h-9 sm:w-9 dark:bg-sky-500 dark:text-slate-950">
              <Sparkles className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            </div>
            <div>
              <div className="font-mono-tech text-[9.5px] font-bold uppercase tracking-wider text-[#0f62fe] sm:text-[10px] dark:text-sky-400">
                Build Complete · Match Found
              </div>
              <h2 className="text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
                Closest Real-World Smartphone
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playDropdown(false);
              onEditSteps();
            }}
            className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 font-mono-tech text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            ← Edit
          </button>
        </div>

        {/* Scrollable Reveal Content */}
        <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto p-4 sm:space-y-4 sm:p-5">
          {/* Featured Match Hero */}
          <div className="rounded-2xl border-2 border-[#0f62fe]/35 bg-gradient-to-br from-[#0f62fe]/[0.06] via-transparent to-transparent p-3.5 sm:p-4 dark:border-sky-400/35 dark:from-sky-500/12">
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[#0f62fe] px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white dark:bg-sky-400 dark:text-slate-950">
                    {activeIndex === 0 ? '#1 Closest Match' : `#${activeIndex + 1} Close Match`}
                  </span>
                  <span className="font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
                    {featured.phone.brand} · {featured.phone.year} · ${featured.phone.priceUsd}
                  </span>
                </div>
                <h3 className="mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                  {featured.phone.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {featured.phone.summary}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end rounded-xl border border-[#0f62fe]/25 bg-white/90 px-3 py-2 shadow-2xs dark:border-sky-400/25 dark:bg-slate-900/80">
                <div className="font-mono-tech text-3xl font-extrabold leading-none text-[#0f62fe] dark:text-sky-400">
                  {featured.matchPercent}%
                </div>
                <span className="mt-1 font-mono-tech text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Similarity
                </span>
              </div>
            </div>

            {/* Overlaid 5-Axis Radar Polygon Comparison + Compact Headline Stats */}
            <div className="mt-3.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0c121a]">
              <RadarScoreChart
                scores={computed.radarScores}
                primaryLabel="Your Design"
                compareScores={realPhoneScores}
                compareLabel={featured.phone.name}
                thermalThrottlePenalty={computed.thermalThrottlePenalty}
              />

              <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2.5 sm:grid-cols-5 dark:border-slate-800">
                <HeadlineStat
                  label="Display"
                  value={`${displaySize.inches}"`}
                  sub={`vs ${featured.phone.screenInches}"`}
                />
                <HeadlineStat
                  label="Thickness"
                  value={`${computed.bodyThicknessMm}mm`}
                  sub={formatSigned(thickDelta, 'mm')}
                />
                <HeadlineStat
                  label="Weight"
                  value={`${computed.totalWeightG}g`}
                  sub={formatSigned(weightDelta, 'g')}
                />
                <HeadlineStat
                  label="Battery"
                  value={`${(config.targetBatteryMah / 1000).toFixed(1)}k`}
                  sub={formatSigned(batteryDelta, '')}
                />
                <HeadlineStat
                  label="Price"
                  value={`~$${computed.estimatedRetailUsd}`}
                  sub={formatSigned(priceDelta, '', '$')}
                />
              </div>
            </div>

            {/* Aligns & Differences */}
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center gap-1 font-mono-tech text-[9.5px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3 w-3" /> What Aligns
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
                  <Diff className="h-3 w-3" /> Key Differences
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

          {/* Interactive Top 4 Runners-Up */}
          <div>
            <div className="mb-2 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Top 4 Matches — Click to Compare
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
                        ? 'border-[#0f62fe] bg-[#0f62fe]/[0.08] ring-1 ring-[#0f62fe]/25 dark:border-sky-400 dark:bg-sky-500/15'
                        : 'border-slate-200 bg-slate-50/75 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 font-mono-tech text-[10px] text-slate-400">
                        <Smartphone className="h-3 w-3" /> #{idx + 1}
                      </span>
                      <span
                        className={`font-mono-tech text-xs font-bold ${
                          isSelected
                            ? 'text-[#0f62fe] dark:text-sky-400'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {item.matchPercent}%
                      </span>
                    </div>
                    <div className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                      {item.phone.name}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                      {item.phone.screenInches}" · {item.phone.batteryMah}mAh · ${item.phone.priceUsd}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Reveal Action Footer */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/90 bg-slate-50/90 px-5 py-3.5 dark:border-slate-800 dark:bg-[#0c121b]/95">
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onTweakInSandbox();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f62fe] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Tweak in Sandbox</span>
          </button>

          <a
            href={getAmazonUkBuyUrl(featured.phone)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => soundEngine.playSelect()}
            title={`Shop ${featured.phone.name} on Amazon UK`}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Buy Phone</span>
            <ExternalLink className="h-3 w-3 opacity-75" />
          </a>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Build Another</span>
          </button>
        </div>
      </aside>
  );
};

function formatSigned(val: number, suffix = '', prefix = ''): string {
  if (Math.abs(val) < 0.01) return 'Exact';
  return `${val > 0 ? '+' : '-'}${prefix}${Math.abs(val)}${suffix}`;
}

const HeadlineStat: React.FC<{
  label: string;
  value: string;
  sub: string;
}> = ({ label, value, sub }) => (
  <div className="rounded-lg bg-slate-50 px-2 py-1.5 text-center dark:bg-slate-900/70">
    <div className="font-mono-tech text-[8.5px] uppercase tracking-wider text-slate-400">{label}</div>
    <div className="font-mono-tech text-[11px] font-bold text-slate-900 dark:text-white">{value}</div>
    <div className="truncate font-mono-tech text-[9px] text-slate-500 dark:text-slate-400">{sub}</div>
  </div>
);
