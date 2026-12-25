import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  Layers,
  MousePointerClick,
  RotateCw,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTabId = 'physics' | 'viewport' | 'custom' | 'modes';

const GUIDE_TABS: { id: GuideTabId; label: string; icon: React.ReactNode }[] = [
  { id: 'physics', label: 'Physics & Flow', icon: <Cpu className="h-3.5 w-3.5" /> },
  { id: 'viewport', label: '3D & Studio', icon: <Eye className="h-3.5 w-3.5" /> },
  { id: 'custom', label: 'Optics & Glyph', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'modes', label: 'Challenges & Match', icon: <Trophy className="h-3.5 w-3.5" /> },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<GuideTabId>('physics');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentIdx = GUIDE_TABS.findIndex((t) => t.id === activeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PhoneCAD Quick Guide & Tutorial"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-2xl dark:border-slate-700 dark:bg-[#101720]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                PhoneCAD Engineering Guide
              </h2>
              <p className="truncate font-mono-tech text-[10.5px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                Parametric smartphone CAD, live physics tradeoffs &amp; Studio controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-2 gap-1 border-b border-slate-200 bg-slate-50/90 px-3 py-2 sm:grid-cols-4 sm:px-4 dark:border-slate-800 dark:bg-[#0c1117]">
          {GUIDE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-white text-[#0f62fe] shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-400 dark:ring-slate-700'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="thin-scroll flex-1 overflow-y-auto p-5">
          {activeTab === 'physics' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Every slider and component dropdown drives a live millimeter-accurate internal
                packaging solver. There are no fake numbers—changing one part physically reshapes
                the rest of the phone in 3D.
              </p>

              <div className="space-y-2.5">
                <StepRow
                  step="01"
                  title="Display Diagonal & Bezels Set the Footprint"
                  detail="Screen diagonal (5.8″–6.9″), panel bezel width (down to 0.72mm on M15 Micro-LIPO OLED), and frame wall thickness determine the exact X × Y chassis cavity."
                />
                <StepRow
                  step="02"
                  title="Cameras, SoC & I/O Claim Real Internal Area"
                  detail="Large 1-inch sensors, folded periscope prisms, stacked logic boards, 3.5mm jacks, and linear haptic motors occupy real space at the top and bottom of the chassis."
                />
                <StepRow
                  step="03"
                  title="Battery Capacity + Chemistry Solve Thickness"
                  detail="Target mAh and cell energy density (Li-Ion vs. Silicon-Carbon) compute the required battery pouch depth inside whatever cavity height remains—automatically thickening or slimming the phone."
                />
                <StepRow
                  step="04"
                  title="Thicker Chassis Absorb Camera Bumps"
                  detail="Camera protrusion equals optical Z-height minus available internal depth. Choosing shallower optics or a slightly thicker battery bay can make the back completely flush."
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#0f62fe]/25 bg-[#0f62fe]/[0.05] p-3 text-xs text-slate-700 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-slate-200">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0f62fe] dark:text-sky-400" />
                <div>
                  <span className="font-semibold">Build vs. Sandbox:</span> Start in{' '}
                  <span className="font-mono-tech font-semibold">Build</span> mode to assemble your
                  phone piece-by-piece and benchmark against 22 real phones, or switch to{' '}
                  <span className="font-mono-tech font-semibold">Sandbox</span> anytime to inspect
                  full engineering readouts, BOM costs, and thermal headroom.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'viewport' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Drag to orbit, scroll to zoom, and use the viewport HUD to inspect both internal
                engineering clearances and photorealistic industrial finishes.
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <FeatureCard
                  icon={<Box className="h-4 w-4 text-[#0f62fe] dark:text-sky-400" />}
                  title="CAD vs. Studio Mode"
                  detail="Switch in the top header between drafting-grid CAD X-Ray view and a reflective infinity-cove Studio product stage."
                />
                <FeatureCard
                  icon={<Sun className="h-4 w-4 text-amber-500" />}
                  title="Light & Dark Studio Lighting"
                  detail="Use the top-right Sun/Moon theme toggle to switch between crisp Light (Tech Cool) and obsidian Dark (Dramatic Rim) Studio lighting."
                />
                <FeatureCard
                  icon={<Eye className="h-4 w-4 text-emerald-500" />}
                  title="CAD Auto Cutaway (No Screen)"
                  detail="Switching to CAD mode automatically hides the front cover glass and display stack so you can inspect every internal component cleanly from the front."
                />
                <FeatureCard
                  icon={<Layers className="h-4 w-4 text-indigo-500" />}
                  title="X-Ray Shell & Exploded View"
                  detail="Use the bottom dock sliders in CAD mode to dial shell opacity or separate every internal layer along the Z axis."
                />
                <FeatureCard
                  icon={<MousePointerClick className="h-4 w-4 text-violet-500" />}
                  title="Click-to-Inspect Parts"
                  detail="Click any 3D module in CAD view to inspect its exact dimensions, weight, and BOM cost—then jump straight to its config tab."
                />
                <FeatureCard
                  icon={<RotateCw className="h-4 w-4 text-cyan-500" />}
                  title="View Dropdown, Explode & PNG"
                  detail="Pick any camera angle (including Bottom / USB-C) from the top View dropdown, toggle Explode independently, spin the Turntable, or export a PNG render."
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-[#141c26]">
                <div className="mb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Keyboard Shortcuts
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono-tech text-[10.5px] text-slate-600 sm:grid-cols-3 dark:text-slate-300">
                  <span><strong>1–6</strong> Camera views</span>
                  <span><strong>C</strong> CAD ↔ Studio</span>
                  <span><strong>E</strong> Toggle Explode</span>
                  <span><strong>M</strong> Mute / Unmute SFX</span>
                  <span><strong>Ctrl+Z</strong> Undo part</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Every category across Body, Core, Optics, Power, and I/O uses compact collapsible
                dropdowns (with keyboard Arrow/Enter/Escape support) for fast iteration.
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <FeatureCard
                  icon={<Sparkles className="h-4 w-4 text-sky-500" />}
                  title="Transparent Back & Glyph LEDs"
                  detail="Pick Transparent Gorilla Glass under Body → Rear Material to expose internal hardware, then enable Minimal C-Ring, Iconic Glyph Matrix, or Cyber Bars with custom LED colors & brightness."
                />
                <FeatureCard
                  icon={<Camera className="h-4 w-4 text-[#0f62fe] dark:text-sky-400" />}
                  title="Standardize Lens Ring Sizes"
                  detail="Under Optics, toggle Uniform Lens Rings to match all outer CNC metal camera bezels for clean symmetry while keeping true inner optical apertures."
                />
                <FeatureCard
                  icon={<Sliders className="h-4 w-4 text-rose-500" />}
                  title="Extra Camera Sensors"
                  detail="Equip dToF LiDAR Scanner, Multi-Zone Laser Autofocus, and IR Temperature Sensor—automatically arranged collision-free across all 5 island layouts."
                />
                <FeatureCard
                  icon={<Smartphone className="h-4 w-4 text-emerald-500" />}
                  title="Two-Tone & Lock-Screen Faces"
                  detail="Customize Back & Rail hex finishes independently, switch between 6 HDR-lit lock-screen wallpapers, and dial concentric Corner Radius from boxy to pebble."
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#141c26] dark:text-slate-300">
                <span>
                  Want an instant showcase? Open <strong className="text-slate-900 dark:text-white">Blueprints</strong> in the top-left panel and load{' '}
                  <span className="font-mono-tech font-semibold text-[#0f62fe] dark:text-sky-400">
                    Transparent Glyph Edition
                  </span>
                  .
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
            </div>
          )}

          {activeTab === 'modes' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <ModeCard
                  icon={<Sliders className="h-4 w-4 text-[#0f62fe] dark:text-sky-400" />}
                  badge="Open-Ended"
                  title="Sandbox Mode"
                  detail="Build anything from a 5.8″ pocket purist phone with a 3.5mm jack and microSD slot to a 6.9″ 1-inch periscope camera monster—with live BOM, retail pricing, and thermal feedback."
                />
                <ModeCard
                  icon={<Trophy className="h-4 w-4 text-amber-500" />}
                  badge="6 Briefs"
                  title="Engineering Challenges"
                  detail="Switch to Challenges in the top header to tackle real hardware briefs: The $499 Flagship Killer, Pocket Powerhouse, No-Bump Enthusiast, Razor-Thin Engineering, Cinema Camera Monster, and Sub-$350 Everyday Champ."
                />
                <ModeCard
                  icon={<Smartphone className="h-4 w-4 text-emerald-500" />}
                  badge="22 Real Phones"
                  title="Closest Real Phone Matcher"
                  detail="Click Closest Phone in the header or readout footer to benchmark your build against 22 real-world flagships and enthusiast devices, complete with similarity scores and side-by-side spec deltas."
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-[#0c1117]">
          <div className="flex items-center gap-1.5">
            {GUIDE_TABS.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                aria-label={`Go to ${t.label}`}
                onClick={() => setActiveTab(t.id)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentIdx
                    ? 'w-5 bg-[#0f62fe] dark:bg-sky-400'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {currentIdx > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab(GUIDE_TABS[currentIdx - 1].id)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            {currentIdx < GUIDE_TABS.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveTab(GUIDE_TABS[currentIdx + 1].id)}
                className="flex items-center gap-1 rounded-lg bg-[#0f62fe] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0353e9] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f62fe] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                Start Designing
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StepRow: React.FC<{ step: string; title: string; detail: string }> = ({
  step,
  title,
  detail,
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#141c26]">
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0f62fe]/12 font-mono-tech text-[10px] font-bold text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
      {step}
    </span>
    <div>
      <div className="text-xs font-bold text-slate-900 dark:text-white">{title}</div>
      <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
        {detail}
      </p>
    </div>
  </div>
);

const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  detail: string;
}> = ({ icon, title, detail }) => (
  <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#141c26]">
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
    </div>
    <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">{detail}</p>
  </div>
);

const ModeCard: React.FC<{
  icon: React.ReactNode;
  badge: string;
  title: string;
  detail: string;
}> = ({ icon, badge, title, detail }) => (
  <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#141c26]">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
      </div>
      <span className="rounded bg-white px-1.5 py-0.5 font-mono-tech text-[9.5px] font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-sky-300 dark:ring-slate-700">
        {badge}
      </span>
    </div>
    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
      {detail}
    </p>
  </div>
);
