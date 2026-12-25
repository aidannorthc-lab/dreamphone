import React, { useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

export interface StudioHueSwatch {
  id: string;
  name: string;
  hex: string;
  isAccentRed?: boolean;
}

/**
 * Curated understated industrial hues (matte/anodized/frosted tones) plus iconic (PRODUCT)RED.
 */
export const STUDIO_HUE_SWATCHES: StudioHueSwatch[] = [
  { id: 'starlight', name: 'Starlight', hex: '#ede9e0' },
  { id: 'natural-ti', name: 'Natural Ti', hex: '#cbc5ba' },
  { id: 'glacier-mist', name: 'Glacier Mist', hex: '#d8e7f4' },
  { id: 'sage-mist', name: 'Sage Mist', hex: '#cadccb' },
  { id: 'lavender-fog', name: 'Lavender Fog', hex: '#ded8ea' },
  { id: 'blush-sand', name: 'Blush Sand', hex: '#eadcd4' },
  { id: 'champagne', name: 'Champagne', hex: '#d4be96' },
  { id: 'slate-steel', name: 'Slate Steel', hex: '#7b8796' },
  { id: 'nordic-teal', name: 'Nordic Teal', hex: '#5a787e' },
  { id: 'forest-moss', name: 'Forest Moss', hex: '#42564a' },
  { id: 'midnight-blue', name: 'Midnight Blue', hex: '#28364c' },
  { id: 'graphite', name: 'Graphite', hex: '#262b33' },
  { id: 'product-red', name: '(PRODUCT)RED', hex: '#ad101f', isAccentRed: true },
];

interface StudioFinishPickerProps {
  currentBackHex: string;
  currentFrameHex: string;
  hasCustomColor: boolean;
  onChangeBackHex: (hex: string) => void;
  onChangeFrameHex: (hex: string) => void;
  onResetCustom: () => void;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 158;
}

export const StudioFinishPicker: React.FC<StudioFinishPickerProps> = ({
  currentBackHex,
  currentFrameHex,
  hasCustomColor,
  onChangeBackHex,
  onChangeFrameHex,
  onResetCustom,
}) => {
  const [target, setTarget] = useState<'back' | 'rails'>('back');
  const activeHex = (target === 'back' ? currentBackHex : currentFrameHex).toLowerCase();
  const matchedSwatch = STUDIO_HUE_SWATCHES.find((s) => s.hex.toLowerCase() === activeHex);

  const handlePickHex = (hex: string) => {
    soundEngine.playComponentSwap(target === 'back' ? 'glass' : 'metal');
    if (target === 'back') {
      onChangeBackHex(hex);
    } else {
      onChangeFrameHex(hex);
    }
  };

  return (
    <div className="mt-2 rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#131b26]">
      {/* Header: Segmented Back / Rails Target + Active Hue Readout + Reset */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              soundEngine.playDropdown(true);
              setTarget('back');
            }}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
              target === 'back'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: currentBackHex }}
            />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playDropdown(true);
              setTarget('rails');
            }}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
              target === 'rails'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: currentFrameHex }}
            />
            <span>Rails</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="max-w-[92px] truncate font-mono-tech text-[9.5px] font-medium text-slate-500 dark:text-slate-400">
            {matchedSwatch ? matchedSwatch.name : activeHex.toUpperCase()}
          </span>
          {hasCustomColor && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUndo();
                onResetCustom();
              }}
              title="Reset custom Back & Rail colors"
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Curated Subtle Industrial Hues + (PRODUCT)RED + Custom Fine-Tune Wheel */}
      <div className="mt-2.5 grid grid-cols-7 gap-1.5">
        {STUDIO_HUE_SWATCHES.map((sw) => {
          const selected = activeHex === sw.hex.toLowerCase();
          const light = isLightHex(sw.hex);
          return (
            <button
              key={sw.id}
              type="button"
              title={sw.name}
              aria-label={`${target === 'back' ? 'Back' : 'Rails'} color: ${sw.name}`}
              aria-pressed={selected}
              onClick={() => handlePickHex(sw.hex)}
              className={`group relative flex h-6.5 w-full items-center justify-center rounded-lg border transition-transform active:scale-95 ${
                selected
                  ? 'scale-105 border-[#0f62fe] ring-2 ring-[#0f62fe]/30 dark:border-sky-400 dark:ring-sky-400/30'
                  : 'border-black/15 hover:scale-105 dark:border-white/15'
              }`}
              style={{ backgroundColor: sw.hex }}
            >
              {selected && (
                <Check
                  className={`h-3 w-3 ${light ? 'text-slate-900' : 'text-white'}`}
                  strokeWidth={3}
                />
              )}
            </button>
          );
        })}

        {/* Sleek Custom Spectrum Wheel Trigger (hides ugly raw browser box!) */}
        <label
          title={`Custom ${target === 'back' ? 'Back' : 'Rails'} Hex Color`}
          className="relative flex h-6.5 w-full cursor-pointer items-center justify-center rounded-lg border border-slate-300/90 transition-transform hover:scale-105 active:scale-95 dark:border-slate-600"
          style={{
            background:
              'conic-gradient(from 0deg, #e2d8d0, #d4e3f0, #cde0d0, #e6d5dc, #e2d8d0)',
          }}
        >
          <Palette className="h-3 w-3 text-slate-700" />
          <input
            type="color"
            aria-label={target === 'back' ? 'Custom Back Color' : 'Custom Rails Color'}
            value={activeHex}
            onChange={(e) => {
              if (target === 'back') onChangeBackHex(e.target.value);
              else onChangeFrameHex(e.target.value);
            }}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
};
