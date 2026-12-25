import React from 'react';
import {
  ArrowRight,
  Box,
  Cpu,
  Layers,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import { REAL_PHONES } from '../data/realPhones';
import { soundEngine } from '../utils/soundEngine';

interface BuildStartOverlayProps {
  hasStartedBefore: boolean;
  onStartFresh: () => void;
  onResumeBuild: () => void;
  onOpenSandbox: () => void;
  onOpenChallenges: () => void;
}

export const BuildStartOverlay: React.FC<BuildStartOverlayProps> = ({
  hasStartedBefore,
  onStartFresh,
  onResumeBuild,
  onOpenSandbox,
  onOpenChallenges,
}) => {
  return (
    <div className="pointer-events-none safe-bottom absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-6">
      {/* Subtle radial spotlight scrim so the floating hero card reads crisply over bright or dark studio stages */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/12 via-transparent to-slate-900/18 dark:from-slate-950/35 dark:via-slate-950/15 dark:to-slate-950/45" />

      <div className="pointer-events-auto relative max-h-full w-full max-w-lg overflow-y-auto rounded-3xl border border-white/65 bg-white/82 p-5 text-center shadow-2xl shadow-slate-900/15 backdrop-blur-xl transition-all sm:p-8 dark:border-slate-700/80 dark:bg-[#0f1622]/85 dark:shadow-black/50">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0f62fe]/25 bg-[#0f62fe]/10 px-2.5 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#0f62fe] sm:px-3 sm:text-[10.5px] dark:border-sky-400/30 dark:bg-sky-400/12 dark:text-sky-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>PhoneCAD · Guided Hardware Studio</span>
        </div>

        {/* Hero Title */}
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:mt-4 sm:text-4xl dark:text-white">
          Build Your Perfect Phone
        </h1>

        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:mt-2.5 sm:text-sm dark:text-slate-300">
          Assemble real smartphone components piece by piece — from screen size and camera optics
          to silicon and battery — then discover which real-world flagship matches your build.
        </p>

        {/* Feature Highlights */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 text-left sm:mt-5 sm:gap-2">
          <div className="rounded-xl border border-slate-200/85 bg-white/75 p-2 sm:p-2.5 dark:border-slate-700/75 dark:bg-slate-900/60">
            <Layers className="h-4 w-4 text-[#0f62fe] dark:text-sky-400" />
            <div className="mt-1 text-[10.5px] font-bold leading-tight text-slate-800 sm:mt-1.5 sm:text-[11px] dark:text-slate-100">
              Piece-by-Piece 3D
            </div>
            <div className="mt-0.5 text-[9.5px] leading-snug text-slate-500 sm:text-[10px] dark:text-slate-400">
              Watch parts snap in live
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/85 bg-white/75 p-2 sm:p-2.5 dark:border-slate-700/75 dark:bg-slate-900/60">
            <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-1 text-[10.5px] font-bold leading-tight text-slate-800 sm:mt-1.5 sm:text-[11px] dark:text-slate-100">
              Real Physics
            </div>
            <div className="mt-0.5 text-[9.5px] leading-snug text-slate-500 sm:text-[10px] dark:text-slate-400">
              Live price, bump &amp; weight
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/85 bg-white/75 p-2 sm:p-2.5 dark:border-slate-700/75 dark:bg-slate-900/60">
            <Box className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <div className="mt-1 text-[10.5px] font-bold leading-tight text-slate-800 sm:mt-1.5 sm:text-[11px] dark:text-slate-100">
              Closest Match
            </div>
            <div className="mt-0.5 text-[9.5px] leading-snug text-slate-500 sm:text-[10px] dark:text-slate-400">
              vs {REAL_PHONES.length} real phones
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="mt-6 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onStartFresh();
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f62fe] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#0f62fe]/30 transition hover:bg-[#0b53dc] active:scale-[0.99] dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/25 dark:hover:bg-sky-400"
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
              className="w-full rounded-xl border border-slate-300/90 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Resume Current Build
            </button>
          )}
        </div>

        {/* Subtle Mode Shortcuts */}
        <div className="mt-5 flex items-center justify-center gap-4 border-t border-slate-200/80 pt-4 text-xs dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onOpenSandbox();
            }}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition hover:text-[#0f62fe] dark:text-slate-300 dark:hover:text-sky-400"
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Open Sandbox</span>
          </button>
          <span className="h-3.5 w-px bg-slate-300 dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onOpenChallenges();
            }}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition hover:text-[#0f62fe] dark:text-slate-300 dark:hover:text-sky-400"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Engineering Challenges</span>
          </button>
        </div>
      </div>
    </div>
  );
};
