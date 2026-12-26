import React, { useEffect } from 'react';
import {
  BookOpen,
  Cpu,
  Hand,
  Layers,
  Maximize2,
  MousePointerClick,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { REAL_PHONES } from '../data/realPhones';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PhoneCAD Quick Guide"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom relative flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-700/80 dark:bg-[#101720]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Compact Header */}
        <div className="flex items-center justify-between border-b border-slate-200/85 px-4 py-3.5 sm:px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                How PhoneCAD Works
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Real components, live 3D tradeoffs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Concise 3-Step Visual Guide + Quick Controls */}
        <div className="thin-scroll flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          <div className="space-y-2">
            <GuideStep
              num="1"
              icon={<Cpu className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
              iconBg="bg-[#0f62fe]/10 dark:bg-sky-500/15"
              title="Pick Real Hardware"
              detail="Choose size, cameras, chip, battery, screen & finish. Every part changes thickness, weight, thermals & price in real time."
            />
            <GuideStep
              num="2"
              icon={<Layers className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
              iconBg="bg-emerald-500/12"
              title="Inspect Inside & Out"
              detail="Toggle Studio / CAD or Explode in the top bar to see the stacked PCB, battery, vapor chamber & camera sensors."
            />
            <GuideStep
              num="3"
              icon={<Smartphone className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />}
              iconBg="bg-violet-500/12"
              title="Match, Save & Share"
              detail={`Finish to match against ${REAL_PHONES.length} real smartphones, save your design, or send a live 3D share link.`}
            />
          </div>

          {/* Ultra-Compact Controls Strip */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/85 p-3 dark:border-slate-800 dark:bg-[#141c26]">
            <div className="mb-2 font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Controls
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ControlHint
                icon={<Hand className="h-3.5 w-3.5 text-[#0f62fe] dark:text-sky-400" />}
                label="Orbit & Flip"
                desc="Drag to spin · Double-tap to flip"
              />
              <ControlHint
                icon={<Maximize2 className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />}
                label="Full-Screen 3D"
                desc="Drag spec pill down or tap expand"
              />
              <ControlHint
                icon={<MousePointerClick className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />}
                label="Inspect Parts"
                desc="Long-press (mobile) or click (PC)"
              />
              <ControlHint
                icon={<SlidersHorizontal className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />}
                label="More Options"
                desc="Tap ⋯ for £/€/$, PNG & spin"
              />
            </div>
          </div>
        </div>

        {/* Single Clean Dismiss CTA */}
        <div className="border-t border-slate-200/85 bg-slate-50/80 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-[#0c1117]">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#0f62fe] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b53dc] active:scale-[0.99] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

const GuideStep: React.FC<{
  num: string;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  detail: string;
}> = ({ num, icon, iconBg, title, detail }) => (
  <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/85 bg-white p-2.5 dark:border-slate-800 dark:bg-[#131b26]">
    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <span className="font-mono-tech text-[10px] font-bold text-slate-400">{num}.</span>
        <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
      </div>
      <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
        {detail}
      </p>
    </div>
  </div>
);

const ControlHint: React.FC<{
  icon: React.ReactNode;
  label: string;
  desc: string;
}> = ({ icon, label, desc }) => (
  <div className="flex items-start gap-1.5 rounded-lg bg-white/90 p-2 dark:bg-slate-900/70">
    <span className="mt-0.5 shrink-0">{icon}</span>
    <div className="min-w-0">
      <div className="text-[10.5px] font-bold leading-tight text-slate-800 dark:text-slate-100">
        {label}
      </div>
      <div className="mt-0.5 text-[9.5px] leading-tight text-slate-500 dark:text-slate-400">
        {desc}
      </div>
    </div>
  </div>
);
