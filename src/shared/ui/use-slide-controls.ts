"use client";
import { useEffect, useRef, type RefObject, type KeyboardEvent, type TouchEvent, type PointerEvent, type MouseEvent } from "react";

export function useSlideControls(
  move: (direction: 1 | -1) => void,
  carousel?: RefObject<HTMLElement | null>,
  trackTouch = false
) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const latestMove = useRef(move);
  useEffect(() => {
    latestMove.current = move;
  }, [move]);

  useEffect(() => {
    const node = carousel?.current;
    if (!node) return;
    let lastTime = -Infinity;
    let distance = 0;
    let turned = false;

    // A trackpad keeps emitting wheel events during momentum after fingers lift.
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const { deltaMode, deltaX, deltaY, timeStamp } = event;
      if (Math.abs(deltaX) <= Math.abs(deltaY) * 1.35) return;
      if (event.cancelable) event.preventDefault();
      const dx = deltaX * (deltaMode === 1 ? 16 : deltaMode === 2 ? node.clientWidth : 1);
      if (timeStamp - lastTime > 180 || (Math.sign(dx) !== Math.sign(distance) && Math.abs(dx) >= 5)) {
        distance = 0;
        turned = false;
      }
      lastTime = timeStamp;
      if (turned) return;
      distance += dx;
      if (Math.abs(distance) < 42) return;
      turned = true;
      latestMove.current(distance > 0 ? 1 : -1);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [carousel]);

  function finish(x: number, y: number) {
    if (!origin.current) return false;
    const dx = x - origin.current.x;
    const dy = y - origin.current.y;
    origin.current = null;
    if (Math.abs(dx) <= 45 || Math.abs(dx) <= 1.4 * Math.abs(dy)) return false;
    move(dx < 0 ? 1 : -1);
    return true;
  }

  function resetOffset() {
    const node = carousel?.current;
    if (!node || !trackTouch) return;
    delete node.dataset.dragging;
    node.style.removeProperty("--swipe-x");
  }

  const dragHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      dragged.current = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      origin.current = { x: event.clientX, y: event.clientY };
      if (event.target instanceof Element) event.target.setPointerCapture?.(event.pointerId);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === "mouse") dragged.current = finish(event.clientX, event.clientY);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === "mouse") origin.current = null;
    },
    onDragStart(event: MouseEvent<HTMLElement>) {
      if (origin.current) event.preventDefault();
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (dragged.current && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      dragged.current = false;
    }
  };

  return {
    ...(carousel ? dragHandlers : {}),
    onKeyDown(event: KeyboardEvent) {
      if (
        !event.currentTarget.contains(event.target as Node) ||
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    },
    onTouchStart(event: TouchEvent) {
      if (!event.currentTarget.contains(event.target as Node)) return;
      resetOffset();
      const touch = event.touches[0];
      origin.current =
        event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchMove(event: TouchEvent) {
      const node = carousel?.current;
      if (!trackTouch || !node || !origin.current || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - origin.current.x;
      const dy = event.touches[0].clientY - origin.current.y;
      if (Math.abs(dx) <= 6 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      node.dataset.dragging = "true";
      node.style.setProperty("--swipe-x", `${dx * 0.8}px`);
      dragged.current = true;
    },
    onTouchCancel() {
      resetOffset();
      origin.current = null;
    },
    onTouchEnd(event: TouchEvent) {
      if (!origin.current) return;
      const touch = event.changedTouches[0];
      resetOffset();
      if (finish(touch.clientX, touch.clientY) && trackTouch) dragged.current = true;
    }
  };
}
