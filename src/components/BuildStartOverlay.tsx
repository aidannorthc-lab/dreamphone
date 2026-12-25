import React from 'react';
import {
  ArrowRight,
  Bookmark,
  Box,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import { REAL_PHONES } from '../data/realPhones';
import { soundEngine } from '../utils/soundEngine';

interface BuildStartOverlayProps {
  hasStartedBefore: boolean;
  savedCount: number;
  onStartFresh: () => void;
  onResumeBuild: () => void;
  onOpenSavedPhones: () => void;
}

export const BuildStartOverlay: React.FC<BuildStartOverlayProps> = ({
  hasStartedBefore,
  savedCount,
  onStartFresh,
  onResumeBuild,
  onOpenSavedPhones,
}) => {
  return (
    <div className="pointer-events-none safe-bottom absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6">
      {/* Whisper-light vignette so the frosted welcome card pops cleanly over the rotating 3D phone */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/8 via-transparent to-slate-900/14 dark:from-slate-950/28 dark:via-slate-950/10 dark:to-slate-950/38" />

      <div className="pointer-events-auto relative max-h-full w-full max-w-[350px] overflow-y-auto rounded-3xl border border-white/60 bg-white/62 p-5 text-center shadow-2xl shadow-slate-900/12 backdrop-blur-xl transition-all sm:max-w-[400px] sm:p-6 dark:border-slate-700/70 dark:bg-[#0e1522]/66 dark:shadow-black/45">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0f62fe]/25 bg-[#0f62fe]/10 px-2.5 py-0.5 font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-[#0f62fe] dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
          <Sparkles className="h-3 w-3" />
          <span>PhoneCAD Studio</span>
        </div>

        {/* Hero Title */}
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px] sm:leading-tight dark:text-white">
          Build Your Perfect Phone
        </h1>

        <p className="mx-auto mt-1.5 max-w-[300px] text-xs leading-relaxed text-slate-600 sm:text-[13px] dark:text-slate-300">
          Pick real hardware piece by piece in live 3D — then see which real-world flagship matches
          your build.
        </p>

        {/* Sleek Compact Frosted Feature Pills */}
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          <div className="rounded-xl border border-white/70 bg-white/55 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/45">
            <Layers className="mx-auto h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              Live 3D
            </div>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/55 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/45">
            <Cpu className="mx-auto h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              Real Physics
            </div>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/55 px-2 py-2 backdrop-blur-md dark:border-slate-700/65 dark:bg-slate-900/45">
            <Box className="mx-auto h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <div className="mt-1 text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-100">
              {REAL_PHONES.length} Matches
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="mt-5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playModeSwitch();
              onStartFresh();
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f62fe] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#0f62fe]/30 transition hover:bg-[#0b53dc] active:scale-[0.99] dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/25 dark:hover:bg-sky-400"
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
              className="w-full rounded-xl border border-white/75 bg-white/65 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white/90 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Resume Current Build
            </button>
          )}

          {savedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playDropdown(true);
                onOpenSavedPhones();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/75 bg-white/65 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white/90 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />
              <span>Saved Phones ({savedCount})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
