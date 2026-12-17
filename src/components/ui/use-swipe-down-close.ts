import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, label, [role='button'], [data-no-swipe-close]";

export function useSwipeDownClose(
  onDismiss: () => void,
  scrollContainerRef?: RefObject<HTMLElement | null>,
) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const stateRef = useRef<{
    source: "pointer" | "touch" | null;
    mode: "handle" | "content";
    engaged: boolean;
    startX: number;
    startY: number;
    lastY: number;
    startTime: number;
  }>({
    source: null,
    mode: "handle",
    engaged: false,
    startX: 0,
    startY: 0,
    lastY: 0,
    startTime: 0,
  });
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const finishDrag = useCallback(() => {
    const s = stateRef.current;
    if (!s.source) return;
    const wasEngaged = s.engaged;
    const deltaY = Math.max(0, s.lastY - s.startY);
    const elapsed = Math.max(1, Date.now() - s.startTime);
    const velocity = deltaY / elapsed;
    const shouldClose = wasEngaged && (deltaY >= 72 || (deltaY >= 40 && velocity > 0.45));
    s.source = null;
    s.engaged = false;
    setDragging(false);
    setDragY(0);
    if (shouldClose) {
      onDismissRef.current();
    }
  }, []);

  useEffect(() => {
    const updateMove = (clientX: number, clientY: number) => {
      const s = stateRef.current;
      if (!s.engaged) {
        const dx = Math.abs(clientX - s.startX);
        const dy = clientY - s.startY;
        if (dy < -6) {
          // Swiping up -> allow normal scrolling and cancel gesture
          s.source = null;
          return;
        }
        if (dy > 8 && dy > dx) {
          if (s.mode === "content" && (scrollContainerRef?.current?.scrollTop ?? 0) > 0) {
            s.source = null;
            return;
          }
          s.engaged = true;
          s.startY = clientY - dy;
          s.startTime = Date.now();
          setDragging(true);
        } else {
          return;
        }
      }
      s.lastY = clientY;
      setDragY(Math.max(0, clientY - s.startY));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.source !== "pointer") return;
      updateMove(e.clientX, e.clientY);
    };
    const onPointerUp = () => {
      if (stateRef.current.source === "pointer") finishDrag();
    };
    const onTouchMove = (e: TouchEvent) => {
      if (stateRef.current.source !== "touch") return;
      const touch = e.touches[0];
      if (!touch) return;
      updateMove(touch.clientX, touch.clientY);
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
  }, [finishDrag, scrollContainerRef]);

  const startDrag = useCallback(
    (source: "pointer" | "touch", mode: "handle" | "content", clientX: number, clientY: number) => {
      const immediate = mode === "handle";
      stateRef.current = {
        source,
        mode,
        engaged: immediate,
        startX: clientX,
        startY: clientY,
        lastY: clientY,
        startTime: Date.now(),
      };
      setDragging(immediate);
      setDragY(0);
    },
    [],
  );

  const makePointerDown = (mode: "handle" | "content") => (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) return;
    if (mode === "handle") {
      e.stopPropagation();
    } else if ((scrollContainerRef?.current?.scrollTop ?? 0) > 0) {
      return;
    }
    startDrag("pointer", mode, e.clientX, e.clientY);
  };

  const makeTouchStart = (mode: "handle" | "content") => (e: React.TouchEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) return;
    if (mode === "handle") {
      e.stopPropagation();
    } else if ((scrollContainerRef?.current?.scrollTop ?? 0) > 0) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    startDrag("touch", mode, touch.clientX, touch.clientY);
  };

  return {
    dragY,
    dragging,
    handleProps: {
      onPointerDown: makePointerDown("handle"),
      onTouchStart: makeTouchStart("handle"),
    },
    contentProps: {
      onPointerDown: makePointerDown("content"),
      onTouchStart: makeTouchStart("content"),
    },
  };
}
