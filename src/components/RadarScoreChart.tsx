import React from 'react';
import { Flame } from 'lucide-react';
import { PhoneRadarScores } from '../types';

interface RadarScoreChartProps {
  scores: PhoneRadarScores;
  primaryLabel?: string;
  compareScores?: PhoneRadarScores;
  compareLabel?: string;
  thermalThrottlePenalty?: number;
  compact?: boolean;
}

const AXES: {
  key: keyof PhoneRadarScores;
  label: string;
  shortLabel: string;
  angleDeg: number;
}[] = [
  { key: 'performance', label: 'Performance', shortLabel: 'Perf', angleDeg: -90 },
  { key: 'camera', label: 'Camera', shortLabel: 'Cam', angleDeg: -18 },
  { key: 'display', label: 'Display', shortLabel: 'Disp', angleDeg: 54 },
  { key: 'battery', label: 'Battery', shortLabel: 'Batt', angleDeg: 126 },
  { key: 'value', label: 'Value', shortLabel: 'Value', angleDeg: 198 },
];

function polarPoint(cx: number, cy: number, radius: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
}

function scoresToPoints(scores: PhoneRadarScores, cx: number, cy: number, maxR: number): string {
  return AXES.map((axis) => {
    const val = Math.max(8, Math.min(100, scores[axis.key])) / 100;
    const [x, y] = polarPoint(cx, cy, maxR * val, axis.angleDeg);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

export const RadarScoreChart: React.FC<RadarScoreChartProps> = ({
  scores,
  primaryLabel = 'Your Design',
  compareScores,
  compareLabel,
  thermalThrottlePenalty = 0,
  compact = false,
}) => {
  const size = compact ? 228 : 264;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const maxR = compact ? 70 : 84;
  const labelR = maxR + (compact ? 22 : 25);

  const rings = [0.25, 0.5, 0.75, 1.0];

  return (
    <div className="flex flex-col items-center">
      {/* Legend when comparing against a real phone */}
      {compareScores && compareLabel && (
        <div className="mb-1.5 flex flex-wrap items-center justify-center gap-3 font-mono-tech text-[10px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f62fe] dark:text-sky-400">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0f62fe]/80 ring-1 ring-[#0f62fe] dark:bg-sky-400/80 dark:ring-sky-400" />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-2.5 w-2.5 rounded-xs border border-dashed border-emerald-500 bg-emerald-500/25" />
            {compareLabel}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[260px] overflow-visible select-none"
        role="img"
        aria-label="5-axis smartphone capability radar chart"
      >
        {/* Concentric Pentagon Grid */}
        {rings.map((frac) => {
          const pts = AXES.map((a) => {
            const [x, y] = polarPoint(cx, cy, maxR * frac, a.angleDeg);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={frac}
              points={pts}
              fill={frac === 1 ? 'currentColor' : 'none'}
              fillOpacity={frac === 1 ? 0.03 : 0}
              stroke="currentColor"
              strokeOpacity={frac === 1 ? 0.22 : 0.12}
              strokeWidth={frac === 1 ? 1.2 : 1}
              className="text-slate-500 dark:text-slate-400"
            />
          );
        })}

        {/* Radial Axis Spokes */}
        {AXES.map((a) => {
          const [x, y] = polarPoint(cx, cy, maxR, a.angleDeg);
          return (
            <line
              key={a.key}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeWidth={1}
              className="text-slate-500 dark:text-slate-400"
            />
          );
        })}

        {/* Comparison Real Phone Polygon (Rendered Underneath Primary) */}
        {compareScores && (
          <g>
            <polygon
              points={scoresToPoints(compareScores, cx, cy, maxR)}
              fill="#10b981"
              fillOpacity={0.18}
              stroke="#10b981"
              strokeWidth={2}
              strokeDasharray="4 3"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />
            {AXES.map((a) => {
              const val = Math.max(8, Math.min(100, compareScores[a.key])) / 100;
              const [x, y] = polarPoint(cx, cy, maxR * val, a.angleDeg);
              return (
                <circle
                  key={`cmp-${a.key}`}
                  cx={x}
                  cy={y}
                  r={3}
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth={1}
                />
              );
            })}
          </g>
        )}

        {/* Primary Designed Phone Polygon */}
        <g>
          <polygon
            points={scoresToPoints(scores, cx, cy, maxR)}
            fill="currentColor"
            fillOpacity={0.22}
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinejoin="round"
            className="text-[#0f62fe] transition-all duration-300 dark:text-sky-400"
          />
          {AXES.map((a) => {
            const val = Math.max(8, Math.min(100, scores[a.key])) / 100;
            const [x, y] = polarPoint(cx, cy, maxR * val, a.angleDeg);
            return (
              <circle
                key={`pri-${a.key}`}
                cx={x}
                cy={y}
                r={3.5}
                fill="currentColor"
                stroke="#ffffff"
                strokeWidth={1.2}
                className="text-[#0f62fe] dark:text-sky-400"
              />
            );
          })}
        </g>

        {/* Axis Labels & Live Scores */}
        {AXES.map((a) => {
          const [lx, ly] = polarPoint(cx, cy, labelR, a.angleDeg);
          const priVal = scores[a.key];
          const cmpVal = compareScores?.[a.key];
          const anchor =
            Math.abs(lx - cx) < 10 ? 'middle' : lx > cx ? 'start' : 'end';
          const dyBase = a.angleDeg === -90 ? -4 : a.angleDeg > 20 && a.angleDeg < 160 ? 6 : 0;

          return (
            <g key={`lbl-${a.key}`}>
              <text
                x={lx}
                y={ly + dyBase}
                textAnchor={anchor}
                className="fill-slate-700 font-mono-tech text-[10px] font-bold uppercase tracking-wider dark:fill-slate-200"
              >
                {compact ? a.shortLabel : a.label}
              </text>
              <text
                x={lx}
                y={ly + dyBase + 12}
                textAnchor={anchor}
                className="fill-[#0f62fe] font-mono-tech text-[10px] font-bold dark:fill-sky-400"
              >
                {priVal}
                {cmpVal !== undefined && (
                  <tspan className="fill-emerald-600 dark:fill-emerald-400">
                    {' '}
                    / {cmpVal}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Thermal Throttle Indicator if Chip Performance is Being Pulled Down */}
      {thermalThrottlePenalty > 0 && (
        <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-amber-700 dark:text-amber-300">
          <Flame className="h-3 w-3 shrink-0" />
          <span>Perf throttled -{thermalThrottlePenalty} pts by thermals</span>
        </div>
      )}
    </div>
  );
};
