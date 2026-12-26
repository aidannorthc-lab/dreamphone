import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Flame,
  Info,
  Layers,
  Scale,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { ComputedPhone, PhoneConfig } from '../types';
import { useCurrency } from '../utils/currency';
import { RadarScoreChart } from './RadarScoreChart';

interface EngineeringDashboardProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  onOpenMatcher: () => void;
  hideHeader?: boolean;
}

export const EngineeringDashboard: React.FC<EngineeringDashboardProps> = ({
  config,
  computed,
  onOpenMatcher,
  hideHeader = false,
}) => {
  const { formatPrice, formatRetail } = useCurrency();
  const [hoveredBomLabel, setHoveredBomLabel] = useState<string | null>(null);
  const noticesRef = useRef<HTMLDivElement>(null);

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
        {/* === PRIMARY COST & MASS HERO === */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-[#141c26]">
            <div className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Est. Retail
            </div>
            <div className="mt-0.5 font-mono-tech text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {formatRetail(computed.estimatedRetailUsd)}
            </div>
            <div className="mt-1 inline-flex items-center rounded bg-slate-200/70 px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              BOM {formatPrice(computed.bomCostUsd)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-[#141c26]">
            <div className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mass &amp; Profile
            </div>
            <div
              className={`mt-0.5 flex items-baseline gap-1 font-mono-tech text-2xl font-bold tracking-tight ${
                computed.totalWeightG > 250
                  ? 'text-rose-600 dark:text-rose-400'
                  : computed.totalWeightG > 225
                    ? 'text-orange-500 dark:text-orange-400'
                    : 'text-slate-900 dark:text-white'
              }`}
            >
              {computed.totalWeightG}
              <span className="text-xs font-normal text-slate-500">g</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 font-mono-tech text-[10px]">
              <span
                className={`font-semibold ${
                  computed.bodyThicknessMm > 13
                    ? 'font-bold text-rose-600 dark:text-rose-400'
                    : computed.bodyThicknessMm > 10
                      ? 'font-bold text-orange-500 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200'
                }`}
              >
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
            <span className="text-slate-800 dark:text-slate-200">{formatPrice(computed.bomCostUsd)}</span>
          </div>
          <div className="flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {computed.costBreakdown.map((item) => {
              const pct = (item.cost / Math.max(1, computed.bomCostUsd)) * 100;
              const dimmed = hoveredBomLabel !== null && hoveredBomLabel !== item.label;
              return (
                <div
                  key={item.label}
                  title={`${item.label}: ${formatPrice(item.cost)} (${Math.round(pct)}%)`}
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
                      {formatPrice(item.cost)}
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
