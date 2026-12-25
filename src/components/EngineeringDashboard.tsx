import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  CheckCircle2,
  ChevronDown,
  Flame,
  Info,
  Layers,
  Scale,
  Smartphone,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CHALLENGES } from '../data/challenges';
import { AppMode, Challenge, ComputedPhone, PhoneConfig } from '../types';
import { RadarScoreChart } from './RadarScoreChart';

interface EngineeringDashboardProps {
  mode: AppMode;
  activeChallenge: Challenge;
  onSelectChallenge: (challenge: Challenge) => void;
  config: PhoneConfig;
  computed: ComputedPhone;
  onOpenMatcher: () => void;
  hideHeader?: boolean;
}

export const EngineeringDashboard: React.FC<EngineeringDashboardProps> = ({
  mode,
  activeChallenge,
  onSelectChallenge,
  config,
  computed,
  onOpenMatcher,
  hideHeader = false,
}) => {
  const [challengeMenuOpen, setChallengeMenuOpen] = useState(false);
  const [hoveredBomLabel, setHoveredBomLabel] = useState<string | null>(null);
  const challengeRef = useRef<HTMLDivElement>(null);
  const noticesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!challengeMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (challengeRef.current && !challengeRef.current.contains(e.target as Node)) {
        setChallengeMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChallengeMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [challengeMenuOpen]);

  const challengeResults = activeChallenge.rules.map((r) => ({
    label: r.label,
    passed: r.check(config, computed),
    actual: r.actualText(config, computed),
  }));
  const passedCount = challengeResults.filter((r) => r.passed).length;
  const allChallengePassed = passedCount === challengeResults.length;

  const isFlushBack = computed.cameraBumpMm <= 0.6;
  const errorWarnings = computed.warnings.filter((w) => w.severity === 'error');
  const activeFeatureTags = [
    config.glyphStyle !== 'none' ? 'Glyph LEDs' : null,
    config.backMaterialId === 'transparent-glass' ? 'Transparent' : null,
    config.uniformLensRings ? 'Uniform Rings' : null,
    config.hasLidarScanner ? 'LiDAR' : null,
    config.hasLaserAutofocus ? 'Laser AF' : null,
    config.hasTempSensor ? 'IR Temp' : null,
  ].filter(Boolean) as string[];

  const scrollToNotices = () => {
    noticesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <aside
      className={`flex h-full w-full flex-col bg-white/95 dark:bg-[#10161e] ${
        hideHeader ? '' : 'border-l border-slate-200/90 dark:border-slate-800'
      }`}
    >
      {/* Header */}
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-slate-200/90 px-3.5 py-2.5 dark:border-slate-800">
          <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Engineering Readout
          </span>
          {computed.isFeasible ? (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" /> FEASIBLE
            </span>
          ) : (
            <button
              type="button"
              onClick={scrollToNotices}
              title="Jump to conflict details"
              className="flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-rose-700 ring-1 ring-rose-500/25 transition hover:bg-rose-500/25 dark:text-rose-400"
            >
              <XCircle className="h-3 w-3" /> CONFLICT ({errorWarnings.length})
            </button>
          )}
        </div>
      )}

      {/* Scrollable Telemetry Body */}
      <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto p-3.5">
        {/* === TOP-SURFACED HARDWARE CONFLICTS (IMMEDIATELY VISIBLE) === */}
        {errorWarnings.length > 0 && (
          <div className="space-y-1.5">
            {errorWarnings.map((err) => (
              <div
                key={`top-${err.id}`}
                className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-[11px] text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/12 dark:text-rose-200"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{err.title}</span>
                </div>
                <p className="mt-0.5 leading-snug opacity-85">{err.detail}</p>
              </div>
            ))}
          </div>
        )}
        {/* === CHALLENGE BRIEF PANEL (WHEN IN CHALLENGES MODE) === */}
        {mode === 'challenges' && (
          <div
            className={`rounded-xl border p-3 transition ${
              allChallengePassed
                ? 'border-emerald-500/60 bg-emerald-500/[0.07] dark:bg-emerald-500/10'
                : 'border-[#0f62fe]/35 bg-[#0f62fe]/[0.04] dark:border-sky-500/35 dark:bg-sky-500/[0.08]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Trophy
                  className={`h-4 w-4 ${
                    allChallengePassed ? 'text-emerald-500' : 'text-[#0f62fe] dark:text-sky-400'
                  }`}
                />
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {allChallengePassed
                    ? 'Brief Passed!'
                    : `Brief · ${passedCount}/${challengeResults.length}`}
                </span>
              </div>

              {/* Custom Challenge Selector Dropdown */}
              <div ref={challengeRef} className="relative">
                <button
                  type="button"
                  aria-label="Select Engineering Challenge"
                  aria-expanded={challengeMenuOpen}
                  aria-haspopup="listbox"
                  onClick={() => setChallengeMenuOpen((o) => !o)}
                  className="flex max-w-[160px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono-tech text-[10px] font-medium text-slate-800 transition hover:border-[#0f62fe] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-400"
                >
                  <span className="truncate">{activeChallenge.title}</span>
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 text-slate-400 transition-transform ${
                      challengeMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {challengeMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Engineering Challenges"
                    className="absolute right-0 z-40 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#131b25]"
                  >
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {CHALLENGES.map((c) => {
                        const selected = c.id === activeChallenge.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              onSelectChallenge(c);
                              setChallengeMenuOpen(false);
                            }}
                            className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left transition ${
                              selected
                                ? 'bg-[#0f62fe]/8 dark:bg-sky-500/15'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                  {c.title}
                                </span>
                                <span className="shrink-0 rounded bg-slate-100 px-1 py-0.2 font-mono-tech text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {c.difficulty}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                                {c.subtitle}
                              </p>
                            </div>
                            {selected && (
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f62fe] dark:text-sky-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {activeChallenge.title}
              </div>
              <span className="rounded bg-white/90 px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold uppercase text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-900/80 dark:text-slate-300 dark:ring-slate-700">
                {activeChallenge.difficulty}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
              {activeChallenge.description}
            </p>

            {/* Challenge progress bar */}
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  allChallengePassed ? 'bg-emerald-500' : 'bg-[#0f62fe] dark:bg-sky-400'
                }`}
                style={{ width: `${(passedCount / Math.max(1, challengeResults.length)) * 100}%` }}
              />
            </div>

            <div className="mt-2.5 space-y-1.5">
              {challengeResults.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white/85 px-2.5 py-1.5 text-[11px] ring-1 ring-slate-200/60 dark:bg-slate-900/75 dark:ring-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {rule.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                    )}
                    <span
                      className={`truncate ${
                        rule.passed
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'font-medium text-slate-900 dark:text-white'
                      }`}
                    >
                      {rule.label}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 font-mono-tech text-[10px] font-semibold ${
                      rule.passed
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {rule.actual}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === PRIMARY COST & MASS HERO === */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-[#141c26]">
            <div className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Est. Retail
            </div>
            <div className="mt-0.5 font-mono-tech text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ${computed.estimatedRetailUsd}
            </div>
            <div className="mt-1 inline-flex items-center rounded bg-slate-200/70 px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              BOM ${computed.bomCostUsd}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-[#141c26]">
            <div className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mass &amp; Profile
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 font-mono-tech text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {computed.totalWeightG}
              <span className="text-xs font-normal text-slate-500">g</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 font-mono-tech text-[10px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {computed.bodyThicknessMm}mm
              </span>
              <span
                className={`rounded px-1 py-0.2 font-medium ${
                  isFlushBack
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                    : computed.cameraBumpMm > 3.8
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {computed.cameraBumpMm > 0.1 ? `+${computed.cameraBumpMm} bump` : 'Flush'}
              </span>
            </div>
          </div>
        </div>

        {/* === EXACT DIMENSIONS GRID === */}
        <div className="rounded-xl border border-slate-200/90 p-3 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Scale className="h-3 w-3" /> Physical Geometry
            </span>
            <span className="rounded bg-[#0f62fe]/8 px-1.5 py-0.5 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-300">
              {computed.screenToBodyRatio}% Screen
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-mono-tech">
            <MetricMini label="Height" value={`${computed.bodyHeightMm} mm`} />
            <MetricMini label="Width" value={`${computed.bodyWidthMm} mm`} />
            <MetricMini
              label="Max Depth"
              value={`${computed.totalThicknessWithBumpMm} mm`}
              highlight={computed.cameraBumpMm > 4.0}
            />
            <MetricMini
              label="Black Bezel"
              value={`${computed.bezelWidthMm} mm`}
              badge={computed.bezelWidthMm <= 0.8 ? 'Micro' : undefined}
            />
          </div>
        </div>

        {/* === PERFORMANCE, THERMALS & ENDURANCE METERS === */}
        <div className="space-y-3 rounded-xl border border-slate-200/90 p-3 dark:border-slate-800">
          <MeterRow
            icon={<BatteryCharging className="h-3.5 w-3.5 text-emerald-500" />}
            label="Est. Screen-on-Time"
            valueText={`${computed.estimatedSotHours} hrs`}
            percent={Math.min(100, (computed.estimatedSotHours / 13) * 100)}
            barColor={computed.estimatedSotHours < 6 ? 'bg-amber-500' : 'bg-emerald-500'}
            sub={`${config.targetBatteryMah.toLocaleString()} mAh · ${computed.batteryEnergyWh} Wh · Cell ${computed.batteryThicknessMm}mm`}
          />

          <MeterRow
            icon={<Flame className="h-3.5 w-3.5 text-orange-500" />}
            label="Thermal Headroom"
            valueText={`${computed.thermalHeadroomPct}%`}
            percent={computed.thermalHeadroomPct}
            barColor={
              computed.thermalHeadroomPct < 65
                ? 'bg-rose-500'
                : computed.thermalHeadroomPct < 80
                  ? 'bg-amber-500'
                  : 'bg-[#0f62fe] dark:bg-sky-400'
            }
            sub={`${computed.coolingCapacityW}W cooling vs ${computed.socTdpW}W SoC TDP`}
          />

          <MeterRow
            icon={<Layers className="h-3.5 w-3.5 text-indigo-500" />}
            label="Internal Packing Density"
            valueText={`${computed.internalFillPercent}%`}
            percent={computed.internalFillPercent}
            barColor="bg-indigo-500"
            sub={`Cavity ${computed.cavityWidthMm}×${computed.cavityHeightMm}mm`}
          />

          {/* 5-Axis Engineering Capability Polygon */}
          <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <div className="mb-1 flex items-center justify-between font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
              <span>5-Axis Profile</span>
              <span className="text-[#0f62fe] dark:text-sky-400">Live Scores</span>
            </div>
            <RadarScoreChart
              scores={computed.radarScores}
              thermalThrottlePenalty={computed.thermalThrottlePenalty}
              compact
            />
          </div>

          {activeFeatureTags.length > 0 && (
            <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
              {activeFeatureTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono-tech text-[9.5px] font-medium text-slate-600 dark:bg-slate-800/80 dark:text-sky-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* === STACKED BOM COST BREAKDOWN === */}
        <div className="rounded-xl border border-slate-200/90 p-3 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>BOM Breakdown</span>
            <span className="text-slate-800 dark:text-slate-200">${computed.bomCostUsd}</span>
          </div>
          <div className="flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {computed.costBreakdown.map((item) => {
              const pct = (item.cost / Math.max(1, computed.bomCostUsd)) * 100;
              const dimmed = hoveredBomLabel !== null && hoveredBomLabel !== item.label;
              return (
                <div
                  key={item.label}
                  title={`${item.label}: $${item.cost} (${Math.round(pct)}%)`}
                  onMouseEnter={() => setHoveredBomLabel(item.label)}
                  onMouseLeave={() => setHoveredBomLabel(null)}
                  style={{ width: `${pct}%`, backgroundColor: item.color }}
                  className={`h-full transition-all duration-200 ${
                    dimmed ? 'opacity-30' : 'opacity-100'
                  }`}
                />
              );
            })}
          </div>
          <div className="mt-2.5 space-y-1">
            {computed.costBreakdown.map((item) => {
              const pct = Math.round((item.cost / Math.max(1, computed.bomCostUsd)) * 100);
              const active = hoveredBomLabel === item.label;
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setHoveredBomLabel(item.label)}
                  onMouseLeave={() => setHoveredBomLabel(null)}
                  className={`flex items-center justify-between rounded px-1 py-0.5 text-[11px] transition ${
                    active ? 'bg-slate-100 dark:bg-slate-800/80' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span
                      className="h-2 w-2 shrink-0 rounded-xs"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono-tech">
                    <span className="text-[9.5px] text-slate-400">{pct}%</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      ${item.cost}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* === WARNINGS & TRADEOFF NOTES === */}
        {computed.warnings.length > 0 && (
          <div ref={noticesRef} className="space-y-1.5">
            <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Engineering Notices ({computed.warnings.length})
            </div>
            {computed.warnings.map((w) => {
              const style =
                w.severity === 'error'
                  ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/12 dark:text-rose-200'
                  : w.severity === 'warning'
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/12 dark:text-amber-200'
                    : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-200';
              return (
                <div key={w.id} className={`rounded-lg border p-2.5 text-[11px] ${style}`}>
                  <div className="flex items-center gap-1.5 font-semibold">
                    {w.severity === 'error' ? (
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                    ) : w.severity === 'warning' ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Info className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{w.title}</span>
                  </div>
                  <p className="mt-0.5 leading-snug opacity-85">{w.detail}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pinned Footer CTA */}
      <div className="shrink-0 border-t border-slate-200/90 bg-white/95 p-3 dark:border-slate-800 dark:bg-[#10161e]">
        <button
          type="button"
          onClick={onOpenMatcher}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0f62fe] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Smartphone className="h-4 w-4" />
          <span>Find Closest Real Phone</span>
        </button>
      </div>
    </aside>
  );
};

const MetricMini: React.FC<{
  label: string;
  value: string;
  highlight?: boolean;
  badge?: string;
}> = ({ label, value, highlight, badge }) => (
  <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60">
    <div className="flex items-center justify-between gap-1 text-[9px] uppercase text-slate-400">
      <span>{label}</span>
      {badge && (
        <span className="rounded bg-slate-900 px-1 py-0.2 text-[8px] font-bold text-white dark:bg-sky-400/20 dark:text-sky-300">
          {badge}
        </span>
      )}
    </div>
    <div
      className={`text-xs font-semibold ${
        highlight
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-slate-800 dark:text-slate-100'
      }`}
    >
      {value}
    </div>
  </div>
);

const MeterRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  valueText: string;
  percent: number;
  barColor: string;
  sub: string;
}> = ({ icon, label, valueText, percent, barColor, sub }) => (
  <div>
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
        {icon}
        {label}
      </span>
      <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
        {valueText}
      </span>
    </div>
    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
      />
    </div>
    <div className="mt-1 font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
      {sub}
    </div>
  </div>
);
