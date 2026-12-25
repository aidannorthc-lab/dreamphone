import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  FolderOpen,
  Share2,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useCurrency } from '../utils/currency';
import { SavedPhoneEntry, copyOrShareBuildLink } from '../utils/savedPhones';
import { soundEngine } from '../utils/soundEngine';

interface SavedPhonesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedPhones: SavedPhoneEntry[];
  onLoadPhone: (entry: SavedPhoneEntry) => void;
  onDeletePhone: (id: string) => void;
  onSaveCurrent?: () => void;
}

function formatSavedDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export const SavedPhonesModal: React.FC<SavedPhonesModalProps> = ({
  isOpen,
  onClose,
  savedPhones,
  onLoadPhone,
  onDeletePhone,
  onSaveCurrent,
}) => {
  const { formatRetail } = useCurrency();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleShare = async (entry: SavedPhoneEntry) => {
    const res = await copyOrShareBuildLink(entry.config, entry.name);
    if (res.shared) {
      soundEngine.playSelect();
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved Custom Phones"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-700/80 dark:bg-[#111822]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0f62fe]/12 text-[#0f62fe] dark:bg-sky-500/15 dark:text-sky-400">
              <Bookmark className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Saved Phones
              </h2>
              <p className="font-mono-tech text-[10px] text-slate-500 dark:text-slate-400">
                {savedPhones.length} {savedPhones.length === 1 ? 'design' : 'designs'} stored on this device
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onSaveCurrent && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  onSaveCurrent();
                }}
                className="flex items-center gap-1 rounded-lg bg-[#0f62fe] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Bookmark className="h-3 w-3" />
                <span>Save Current</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Saved Phones"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Saved List */}
        <div className="flex-1 space-y-2 overflow-y-auto p-3.5 sm:p-4">
          {savedPhones.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
              <Smartphone className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                No saved phones yet
              </p>
              <p className="mt-1 max-w-[240px] text-[11px] text-slate-500 dark:text-slate-400">
                Finish designing a phone and tap <span className="font-semibold">Save Phone</span> to keep it here for quick reloading or sharing.
              </p>
            </div>
          ) : (
            savedPhones.map((entry) => {
              const isCopied = copiedId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-2.5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#151e2b]"
                >
                  {/* Colorway mini-phone swatch + info */}
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div
                      className="relative flex h-11 w-7 shrink-0 items-start justify-start rounded-md p-1 shadow-xs"
                      style={{
                        backgroundColor: entry.summary.backHex,
                        border: `2.5px solid ${entry.summary.frameHex}`,
                      }}
                    >
                      <span className="h-2.5 w-1.5 rounded-[2px] bg-slate-900/55" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {entry.name}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[9.5px] text-slate-400">
                          {formatSavedDate(entry.savedAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[10px] text-slate-600 dark:text-slate-300">
                        {formatRetail(entry.summary.retailUsd)} · {entry.summary.inches}" ·{' '}
                        {entry.summary.thicknessMm}mm · {entry.summary.weightG}g
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[9.5px] text-slate-400">
                        Closest: {entry.summary.matchName} ({entry.summary.matchPercent}%)
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playModeSwitch();
                        onLoadPhone(entry);
                        onClose();
                      }}
                      title="Load this phone in 3D Studio"
                      className="flex items-center gap-1 rounded-lg bg-[#0f62fe] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                    >
                      <FolderOpen className="h-3 w-3" />
                      <span>Load</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(entry)}
                      title="Copy shareable link for this phone"
                      className={`flex items-center justify-center rounded-lg border p-1.5 transition ${
                        isCopied
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-[#0f62fe] hover:text-[#0f62fe] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUndo();
                        onDeletePhone(entry.id);
                      }}
                      title="Delete saved phone"
                      className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
