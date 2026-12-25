import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSheetDragOptions {
  enabled: boolean;
  /** Clamp range for visual rubber-band offset during drag */
  minOffset?: number;
  maxOffset?: number;
  /** Called with total vertical delta (px) on pointer release */
  onRelease: (dy: number) => void;
}

/**
 * Reliable window-level pointer drag hook for mobile bottom-sheet headers.
 * Attaches `pointermove` / `pointerup` / `pointercancel` on `window` upon
 * `pointerdown` so dragging past the ~54px header strip never drops the gesture.
 */
export function useSheetDrag({
  enabled,
  minOffset = -28,
  maxOffset = 28,
  onRelease,
}: UseSheetDragOptions) {
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const startYRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  const onReleaseRef = useRef(onRelease);
  onReleaseRef.current = onRelease;

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled) return;
      // Only track primary mouse button or touch/pen
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      cleanupRef.current?.();
      startYRef.current = e.clientY;
      didDragRef.current = false;

      const handleMove = (ev: PointerEvent) => {
        if (startYRef.current === null) return;
        const dy = ev.clientY - startYRef.current;
        if (Math.abs(dy) > 8) didDragRef.current = true;
        const clamped = Math.max(minOffset, Math.min(maxOffset, dy * 0.42));
        setDragOffsetY(clamped);
      };

      const finish = (ev?: PointerEvent) => {
        const startY = startYRef.current;
        startYRef.current = null;
        setDragOffsetY(0);
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
        cleanupRef.current = null;

        if (ev && startY !== null) {
          onReleaseRef.current(ev.clientY - startY);
        }
        // Reset didDrag slightly after click phase so accidental clicks after a drag are suppressed
        window.setTimeout(() => {
          didDragRef.current = false;
        }, 60);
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
    [enabled, minOffset, maxOffset]
  );

  return {
    dragOffsetY,
    didDragRef,
    onPointerDown,
  };
}
