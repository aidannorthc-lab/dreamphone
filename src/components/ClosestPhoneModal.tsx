import React, { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  Bookmark,
  Check,
  Cpu,
  Diff,
  DollarSign,
  ExternalLink,
  Layers,
  Radar,
  Scale,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
  X,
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
import { copyOrShareBuildLink } from '../utils/savedPhones';
import { soundEngine } from '../utils/soundEngine';
import { RadarScoreChart } from './RadarScoreChart';

interface ClosestPhoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: PhoneConfig;
  computed: ComputedPhone;
  onSavePhone?: () => void;
}

const MODAL_SCAN_DURATION_MS = 650;

export const ClosestPhoneModal: React.FC<ClosestPhoneModalProps> = ({
  isOpen,
  onClose,
  config,
  computed,
  onSavePhone,
}) => {
  const { formatRetail } = useCurrency();
  const [justSaved, setJustSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const results = useMemo(
    () => findClosestRealPhones(config, computed, 4),
    [config, computed]
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanIndex, setScanIndex] = useState(0);

  // Always run the quick ~1.8s hardware benchmark scan whenever the modal opens
  useEffect(() => {
    if (!isOpen) {
      setIsScanning(false);
      setScanProgress(0);
      return;
    }

    setSelectedIndex(0);
    setIsScanning(true);
    setScanProgress(0);
    setScanIndex(0);

    let start: number | null = null;
    let rafId = 0;
    let lastAudioStep = -1;
    let completed = false;

    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start);
      const pct = Math.min(1, elapsed / MODAL_SCAN_DURATION_MS);
      setScanProgress(pct);

      const phoneStep = Math.max(0, Math.floor(elapsed / 45));
      setScanIndex(phoneStep % Math.max(1, REAL_PHONES.length));

      const audioStep = Math.floor(pct * 3);
      if (audioStep > lastAudioStep && audioStep < 3) {
        lastAudioStep = audioStep;
        soundEngine.playScanTick(pct);
      }

      if (pct < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        soundEngine.playReveal();
        setIsScanning(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || results.length === 0) return null;

  const activeIndex = Math.min(selectedIndex, results.length - 1);
  const featured = results[activeIndex];
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const realPhoneScores = estimateRealPhoneScores(featured.phone);

  if (isScanning) {
    const stageIndex = scanProgress < 0.34 ? 0 : scanProgress < 0.72 ? 1 : 2;
    const safeScanIdx =
      REAL_PHONES.length > 0
        ? ((scanIndex % REAL_PHONES.length) + REAL_PHONES.length) % REAL_PHONES.length
        : 0;
    const scannedPhone = REAL_PHONES[safeScanIdx] ?? REAL_PHONES[0];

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
        label: 'Computing trait similarity & 5-axis radar score',
        meta: `${displaySize.inches}" · ${config.targetBatteryMah.toLocaleString()} mAh · ~${formatRetail(computed.estimatedRetailUsd)}`,
      },
    ];

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Benchmarking Closest Real Smartphone"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-2xl backdrop-blur-xl dark:border-sky-500/30 dark:bg-[#0e1622]/95"
          onClick={(e) => e.stopPropagation()}
        >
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
              {Math.round(scanProgress * 100)}%
            </div>
          </div>

          {/* Animated Progress Track */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0f62fe] via-sky-500 to-cyan-400 transition-[width] duration-75"
              style={{ width: `${Math.round(scanProgress * 100)}%` }}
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
                    <div className="truncate font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                      {st.meta}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Closest Match"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[86vh] sm:rounded-2xl dark:border-slate-700 dark:bg-[#101720]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrollable Content (concise header scrolls cleanly with the rest of the UI!) */}
        <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto p-4 sm:space-y-4 sm:p-5">
          {/* Concise Inline Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                Closest Match
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Featured Match Hero Card */}
          <div className="rounded-xl border border-[#0f62fe]/35 bg-gradient-to-br from-[#0f62fe]/[0.04] to-transparent p-3.5 sm:p-4 dark:border-sky-400/35 dark:from-sky-500/10">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#0f62fe] px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white dark:bg-sky-400 dark:text-slate-950">
                    {activeIndex === 0 ? '#1 Best Match' : `#${activeIndex + 1} Close Match`}
                  </span>
                  <span className="font-mono-tech text-xs text-slate-500 dark:text-slate-400">
                    {featured.phone.brand} · {featured.phone.year} · MSRP {formatRetail(featured.phone.priceUsd)}
                  </span>
                </div>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {featured.phone.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {featured.phone.summary}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <a
                    href={getAmazonUkBuyUrl(featured.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-2xs transition hover:bg-amber-300"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Buy on Amazon UK</span>
                    <ExternalLink className="h-3 w-3 opacity-75" />
                  </a>

                  {onSavePhone && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        onSavePhone();
                        setJustSaved(true);
                        window.setTimeout(() => setJustSaved(false), 2000);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                        justSaved
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:border-[#0f62fe] hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {justSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                      <span>{justSaved ? 'Saved!' : 'Save Phone'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      const res = await copyOrShareBuildLink(config);
                      if (res.shared) {
                        soundEngine.playSelect();
                        setLinkCopied(true);
                        window.setTimeout(() => setLinkCopied(false), 2000);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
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

              <div className="flex shrink-0 flex-col items-end rounded-xl border border-[#0f62fe]/20 bg-white/80 px-3 py-2 dark:border-sky-400/20 dark:bg-slate-900/70">
                <div className="font-mono-tech text-3xl font-bold leading-none text-[#0f62fe] dark:text-sky-400">
                  {featured.matchPercent}%
                </div>
                <span className="mt-1 font-mono-tech text-[9.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Spec Similarity
                </span>
              </div>
            </div>

            {/* Overlaid 5-Axis Radar Polygon Comparison + Ultra-Compact Icon Comparison Strip */}
            <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0d131b]">
              <RadarScoreChart
                scores={computed.radarScores}
                primaryLabel="Your Design"
                compareScores={realPhoneScores}
                compareLabel={featured.phone.name}
                thermalThrottlePenalty={computed.thermalThrottlePenalty}
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                <CompactStatPill
                  icon={<Smartphone className="h-3 w-3 text-[#0f62fe] dark:text-sky-400" />}
                  title="Display"
                  mine={`${displaySize.inches}"`}
                  theirs={`${featured.phone.screenInches}"`}
                />
                <CompactStatPill
                  icon={<Layers className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />}
                  title="Thickness"
                  mine={`${computed.bodyThicknessMm}`}
                  theirs={`${featured.phone.thicknessMm}mm`}
                />
                <CompactStatPill
                  icon={<Scale className="h-3 w-3 text-slate-500 dark:text-slate-400" />}
                  title="Weight"
                  mine={`${computed.totalWeightG}`}
                  theirs={`${featured.phone.weightG}g`}
                />
                <CompactStatPill
                  icon={<BatteryCharging className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />}
                  title="Battery"
                  mine={`${(config.targetBatteryMah / 1000).toFixed(1)}k`}
                  theirs={`${(featured.phone.batteryMah / 1000).toFixed(1)}k`}
                />
                <CompactStatPill
                  icon={<DollarSign className="h-3 w-3 text-amber-500 dark:text-amber-400" />}
                  title="Price"
                  mine={formatRetail(computed.estimatedRetailUsd)}
                  theirs={formatRetail(featured.phone.priceUsd)}
                />
              </div>
            </div>

            {/* Match & Diff Pills */}
            <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" /> What Aligns
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {featured.matches.map((m, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                  <Diff className="h-3.5 w-3.5" /> Key Differences
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {featured.differences.length > 0 ? (
                    featured.differences.map((d, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
                      >
                        {d}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-slate-500">Almost an exact twin!</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive All Top Matches Strip */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Top 4 Matches — Click Any Device to Compare
              </h4>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.phone.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#0f62fe] bg-[#0f62fe]/[0.06] ring-1 ring-[#0f62fe]/35 dark:border-sky-400 dark:bg-sky-500/12 dark:ring-sky-400/30'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-[#141c26] dark:hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                          #{idx + 1} · {item.phone.brand}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                            isSelected
                              ? 'bg-[#0f62fe] text-white dark:bg-sky-400 dark:text-slate-950'
                              : 'bg-slate-900 text-white dark:bg-sky-500/20 dark:text-sky-300'
                          }`}
                        >
                          {item.matchPercent}%
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        <Smartphone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{item.phone.name}</span>
                      </div>
                      <div className="mt-1 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {item.phone.screenInches}" · {item.phone.thicknessMm}mm · {item.phone.weightG}g
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                        {item.phone.batteryMah}mAh · {formatRetail(item.phone.priceUsd)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CompactStatPill: React.FC<{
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
