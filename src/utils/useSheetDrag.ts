import { useCallback, useEffect, useRef, useState } from 'react';

interface UseLiveSheetDragOptions {
  enabled: boolean;
  isCollapsed: boolean;
  /** Maximum downward travel in px (expandedHeight - collapsedHeight) */
  maxTravelPx: number;
  /** Called on release when the sheet should snap UP (false) or DOWN (true) */
  onSnap: (collapsed: boolean) => void;
}

/**
 * Full 1:1 live-tracking pointer drag hook for mobile bottom sheets.
 * Tracks vertical movement smoothly across the entire window (`0..maxTravelPx`),
 * then snaps cleanly either UP (`collapsed = false`) or DOWN (`collapsed = true`) on release.
 */
export function useLiveSheetDrag({
  enabled,
  isCollapsed,
  maxTravelPx,
  onSnap,
}: UseLiveSheetDragOptions) {
  const [dragTranslateY, setDragTranslateY] = useState<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const startTranslateRef = useRef<number>(0);
  const lastTranslateRef = useRef<number>(0);
  const didDragRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  const onSnapRef = useRef(onSnap);
  onSnapRef.current = onSnap;
  const isCollapsedRef = useRef(isCollapsed);
  isCollapsedRef.current = isCollapsed;
  const maxTravelRef = useRef(maxTravelPx);
  maxTravelRef.current = maxTravelPx;

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      cleanupRef.current?.();
      const maxT = Math.max(1, maxTravelRef.current);
      const baseT = isCollapsedRef.current ? maxT : 0;

      startYRef.current = e.clientY;
      startTranslateRef.current = baseT;
      lastTranslateRef.current = baseT;
      didDragRef.current = false;

      const handleMove = (ev: PointerEvent) => {
        if (startYRef.current === null) return;
        const dy = ev.clientY - startYRef.current;
        if (Math.abs(dy) > 6) {
          didDragRef.current = true;
        }
        if (!didDragRef.current) return;
        const nextT = Math.max(0, Math.min(maxT, startTranslateRef.current + dy));
        lastTranslateRef.current = nextT;
        setDragTranslateY(nextT);
      };

      const finish = (ev?: PointerEvent) => {
        const startY = startYRef.current;
        const wasDragging = didDragRef.current;
        startYRef.current = null;
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
        cleanupRef.current = null;

        setDragTranslateY(null);

        if (wasDragging && ev && startY !== null) {
          const dy = ev.clientY - startY;
          const finalT = Math.max(0, Math.min(maxT, startTranslateRef.current + dy));
          const startedCollapsed = isCollapsedRef.current;

          let nextCollapsed = startedCollapsed;
          if (!startedCollapsed) {
            // Snap DOWN if dragged past 36px down or past 42% of travel
            if (dy > 36 || finalT > maxT * 0.42) {
              nextCollapsed = true;
            }
          } else {
            // Snap UP if dragged past 36px up or past 58% of travel
            if (dy < -36 || finalT < maxT * 0.58) {
              nextCollapsed = false;
            }
          }

          if (nextCollapsed !== startedCollapsed) {
            onSnapRef.current(nextCollapsed);
          }
        }

        window.setTimeout(() => {
          didDragRef.current = false;
        }, 70);
      };

      const handleUp = (ev: PointerEvent) => finish(ev);
      const handleCancel = () => finish(undefined);

      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleCancel);
      cleanupRef.current = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
      };
    },
    [enabled]
  );

  const isDragging = dragTranslateY !== null;
  const currentTranslateY = isDragging
    ? dragTranslateY
    : isCollapsed
      ? Math.max(0, maxTravelPx)
      : 0;

  return {
    currentTranslateY,
    isDragging,
    didDragRef,
    onPointerDown,
  };
}
