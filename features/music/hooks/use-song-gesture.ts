"use client";

import { useEffect, useRef, type PointerEvent, type MouseEvent } from "react";

interface Point { x: number; y: number; id: number; card: HTMLElement }

export function useSongGesture(open: () => void, enqueue: () => void, blocked: boolean, songId: string) {
  const start = useRef<Point | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const consumed = useRef(false);

  function reset() {
    window.clearTimeout(timer.current);
    if (start.current) delete start.current.card.dataset.swipe;
    start.current = null;
  }
  useEffect(() => reset, [songId]);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "touch") return;
    reset();
    consumed.current = false;
    const card = e.currentTarget;
    if (!e.isPrimary || !card.contains(e.target as Node) || (e.target as Element).closest("button,a,input,[role=button]")) return;
    start.current = { id:e.pointerId, x:e.clientX, y:e.clientY, card };
    if (card.closest("[data-multi-select]")) return;
    timer.current = window.setTimeout(() => {
      consumed.current = true;
      reset();
      open();
    }, 500);
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const point = start.current;
    if (!point || point.id !== e.pointerId) return;
    const dx = e.clientX - point.x, dy = e.clientY - point.y;
    if (Math.hypot(dx, dy) < 8) return;
    window.clearTimeout(timer.current);
    if (Math.abs(dy) > Math.abs(dx)) return reset();
    if (Math.abs(dx) >= 52 && (dx < 0 || !blocked)) point.card.dataset.swipe = dx < 0 ? "menu" : "queue";
    else delete point.card.dataset.swipe;
  }

  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const point = start.current;
    if (!point || point.id !== e.pointerId) return;
    reset();
    const dx = e.clientX - point.x, dy = e.clientY - point.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    consumed.current = true;
    if (dx < 0) open();
    else if (!blocked) enqueue();
  }

  function onClickCapture(e: MouseEvent<HTMLElement>) {
    if (!consumed.current || !e.currentTarget.contains(e.target as Node) || !e.detail) return;
    consumed.current = false;
    e.stopPropagation();
    e.preventDefault();
  }
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel:reset, onClickCapture };
}
