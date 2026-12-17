import { useCallback, useEffect, useRef, useState } from "react";

const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, [role='button'], [data-no-swipe-close]";

export function useSwipeDownClose(onDismiss: () => void) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const stateRef = useRef<{
    source: "pointer" | "touch" | null;
    startY: number;
    lastY: number;
    startTime: number;
  }>({ source: null, startY: 0, lastY: 0, startTime: 0 });
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const finishDrag = useCallback(() => {
    const s = stateRef.current;
    if (!s.source) return;
    const deltaY = Math.max(0, s.lastY - s.startY);
    const elapsed = Math.max(1, Date.now() - s.startTime);
    const velocity = deltaY / elapsed;
    const shouldClose = deltaY >= 72 || (deltaY >= 40 && velocity > 0.45);
    s.source = null;
    setDragging(false);
    setDragY(0);
    if (shouldClose) {
      onDismissRef.current();
    }
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const s = stateRef.current;
      if (s.source !== "pointer") return;
      s.lastY = e.clientY;
      setDragY(Math.max(0, e.clientY - s.startY));
    };
    const onPointerUp = () => {
      if (stateRef.current.source === "pointer") finishDrag();
    };
    const onTouchMove = (e: TouchEvent) => {
      const s = stateRef.current;
      if (s.source !== "touch") return;
      const y = e.touches[0]?.clientY;
      if (typeof y !== "number") return;
      s.lastY = y;
      setDragY(Math.max(0, y - s.startY));
    };
    const onTouchEnd = () => {
      if (stateRef.current.source === "touch") finishDrag();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [finishDrag]);

  const startDrag = useCallback((source: "pointer" | "touch", clientY: number) => {
    stateRef.current = {
      source,
      startY: clientY,
      lastY: clientY,
      startTime: Date.now(),
    };
    setDragging(true);
    setDragY(0);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      startDrag("pointer", e.clientY);
    },
    [startDrag],
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      const y = e.touches[0]?.clientY;
      if (typeof y !== "number") return;
      startDrag("touch", y);
    },
    [startDrag],
  );

  return {
    dragY,
    dragging,
    handleProps: {
      onPointerDown: handlePointerDown,
      onTouchStart: handleTouchStart,
    },
  };
}
