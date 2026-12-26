import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Box,
  Cpu,
  Layers,
} from 'lucide-react';
import { REAL_PHONES } from '../data/realPhones';
import { soundEngine } from '../utils/soundEngine';

interface BuildStartOverlayProps {
  hasStartedBefore: boolean;
  savedCount: number;
  onStartFresh: () => void;
  onResumeBuild: () => void;
  onOpenSavedPhones: () => void;
  onOpenGuide: () => void;
}

export const BuildStartOverlay: React.FC<BuildStartOverlayProps> = ({
  hasStartedBefore,
  savedCount,
  onStartFresh,
  onResumeBuild,
  onOpenSavedPhones,
  onOpenGuide,
}) => {
  return (
    <div className="pointer-events-none safe-bottom absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6">
      {/* Whisper-light studio vignette so the frosted welcome card floats crisply over the rotating 3D phone */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/6 via-transparent to-slate-900/14 dark:from-slate-950/28 dark:via-slate-950/8 dark:to-slate-950/38" />

      <div className="pointer-events-auto relative max-h-full w-full max-w-[356px] overflow-y-auto rounded-[28px] border border-white/70 bg-white/64 p-5 text-center shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] backdrop-blur-xl transition-all sm:max-w-[404px] sm:p-6 dark:border-slate-700/70 dark:bg-[#0d1420]/68 dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.6)]">
        {/* === PHONECAD SIGNATURE LOGO (Clean "Phone" + Technical Blueprint "CAD") === */}
        <div className="flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 select-none">
            <span className="text-[30px] font-extrabold leading-none tracking-[-0.04em] text-slate-900 sm:text-[34px] dark:text-white">
              Phone
            </span>

            {/* Precision Blueprint CAD Drafting Box */}
            <span className="relative inline-flex items-center justify-center rounded-md border border-[#0f62fe]/45 bg-[#0f62fe]/[0.09] px-2 py-1 shadow-[inset_0_0_0_1px_rgba(15,98,254,0.08)] dark:border-sky-400/50 dark:bg-sky-400/[0.12]">
              {/* Blueprint Drafting Grid Hairline Accent */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-md opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(15,98,254,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,98,254,0.22) 1px, transparent 1px)',
                  backgroundSize: '6px 6px',
                }}
              />
              {/* 4 Precision CAD Corner Registration Ticks */}
              <span className="pointer-events-none absolute -top-0.5 -left-0.5 h-1.5 w-1.5 border-t-[1.5px] border-l-[1.5px] border-[#0f62fe] dark:border-sky-400" />
              <span className="pointer-events-none absolute -top-0.5 -right-0.5 h-1.5 w-1.5 border-t-[1.5px] border-r-[1.5px] border-[#0f62fe] dark:border-sky-400" />
              <span className="pointer-events-none absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 border-b-[1.5px] border-l-[1.5px] border-[#0f62fe] dark:border-sky-400" />
              <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 border-b-[1.5px] border-r-[1.5px] border-[#0f62fe] dark:border-sky-400" />

              <span className="relative font-mono-tech text-[21px] font-bold leading-none tracking-[0.14em] text-[#0f62fe] sm:text-[23px] dark:text-sky-400">
                CAD
              </span>
            </span>
          </div>

          <span className="mt-1.5 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.2em] text-slate-500/90 dark:text-slate-400">
            3D Smartphone Hardware Studio
          </span>
        </div>

        {/* Crisp Hero Tagline */}
        <h1 className="mt-4 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
          Build Your Perfect Phone
        </h1>

        <p className="mx-auto mt-1 max-w-[295px] text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Pick real components in live 3D, feel real space &amp; cost tradeoffs, and discover your
          closest real-world match.
        </p>

        {/* Refined Compact Feature Pills */}
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          <div className="rounded-xl border border-white/75 bg-white/58 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/50">
            <Layers className="mx-auto h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              Live 3D
            </div>
          </div>
          <div className="rounded-xl border border-white/75 bg-white/58 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/50">
            <Cpu className="mx-auto h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              Real Physics
            </div>
          </div>
          <div className="rounded-xl border border-white/75 bg-white/58 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/50">
            <Box className="mx-auto h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              {REAL_PHONES.length} Matches
            </div>
          </div>
        </div>

        {/* Action Stack: Primary Start CTA + Guide & Saved Phones */}
        <div className="mt-5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onStartFresh();
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#1a6dff] to-[#0f62fe] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#0f62fe]/30 transition hover:brightness-105 active:scale-[0.99] dark:from-sky-400 dark:to-sky-500 dark:text-slate-950 dark:shadow-sky-500/25"
          >
            <span>Start Building</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>

          {hasStartedBefore && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                onResumeBuild();
              }}
              className="w-full rounded-xl border border-white/80 bg-white/72 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white/95 dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Resume Current Build
            </button>
          )}

          <div
            className={`grid w-full gap-2 ${savedCount > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.playDropdown(true);
                onOpenGuide();
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white/92 dark:border-slate-700 dark:bg-slate-800/65 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
              <span>Quick Guide</span>
            </button>

            {savedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDropdown(true);
                  onOpenSavedPhones();
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white/92 dark:border-slate-700 dark:bg-slate-800/65 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
                <span>Saved ({savedCount})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
