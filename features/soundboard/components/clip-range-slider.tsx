"use client";

import { useRef } from "react";

type Handle = "start" | "end" | "body" | "playhead" | "seek";

export function ClipRangeSlider({ start, end, min = 0, max, minDuration = 1, onChange, onSeek, disabled = false, waveformUrl, playhead }: {
  start: number;
  end: number;
  min?: number;
  max: number;
  minDuration?: number;
  onChange: (start: number, end: number) => void;
  onSeek?: (time: number) => void;
  disabled?: boolean;
  waveformUrl?: string | null;
  playhead?: number;
}) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ handle: Handle; x: number; start: number; end: number; moved: boolean } | null>(null);
  const percent = (value: number) => `${(value - min) / (max - min) * 100}%`;

  const earliest = Math.max(min, end - 30);
  const latest = Math.min(max, start + 30);
  const resize = (handle: Handle, time: number) => {
    const value = Math.round(time * 10) / 10;
    if (handle === "start") onChange(Math.max(earliest, Math.min(value, end - minDuration)), end);
    else onChange(start, Math.min(latest, Math.max(value, start + minDuration)));
  };

  const move = (clientX: number, drag: NonNullable<typeof dragging.current>) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect) return;
    if (drag.handle === "body") {
      const length = drag.end - drag.start;
      const delta = Math.round((clientX - drag.x) / (rect.width - 40) * (max - min) * 10) / 10;
      const nextStart = Math.max(min, Math.min(max - length, Math.round((drag.start + delta) * 10) / 10));
      onChange(nextStart, Math.round((nextStart + length) * 10) / 10);
      return;
    }
    const value = Math.round((min + Math.max(0, Math.min(1, (clientX - rect.left - 20) / (rect.width - 40))) * (max - min)) * 10) / 10;
    if (drag.handle === "playhead" || drag.handle === "seek") { onSeek?.(Math.max(start, Math.min(end, value))); return; }
    resize(drag.handle, value);
  };

  const keyDown = (event: React.KeyboardEvent<HTMLButtonElement>, handle: Handle) => {
    const current = handle === "start" ? start : end;
    const value = event.key === "Home" ? min : event.key === "End" ? max
      : event.key === "ArrowLeft" || event.key === "ArrowDown" ? current - 0.1
      : event.key === "ArrowRight" || event.key === "ArrowUp" ? current + 0.1 : null;
    if (value === null) return;
    event.preventDefault();
    resize(handle, value);
  };

  return (
    <div
      ref={track}
      className={`relative h-24 select-none rounded-lg ${disabled ? "cursor-wait opacity-50" : "touch-none"}`}
      onPointerDown={(event) => {
        if (disabled) return;
        const target = event.target as HTMLElement;
        const named = target.closest<HTMLElement>("[data-handle]")?.dataset.handle as Handle | undefined;
        const rect = track.current?.getBoundingClientRect();
        if (!rect) return;
        const position = min + (event.clientX - rect.left - 20) / (rect.width - 40) * (max - min);
        const handle = named ?? (onSeek ? "seek" : Math.abs(position - start) <= Math.abs(position - end) ? "start" : "end");
        dragging.current = { handle, x: event.clientX, start, end, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        if (handle === "start" || handle === "end" || handle === "playhead") move(event.clientX, dragging.current);
      }}
      onPointerMove={(event) => { const drag = dragging.current; if (disabled || !drag) return; if (Math.abs(event.clientX - drag.x) > 3) drag.moved = true; if (drag.moved) move(event.clientX, drag); }}
      onPointerUp={(event) => {
        const drag = dragging.current;
        dragging.current = null;
        if (!drag || drag.moved || !onSeek || (drag.handle !== "body" && drag.handle !== "seek")) return;
        const rect = track.current?.getBoundingClientRect();
        if (!rect) return;
        const value = Math.round((min + Math.max(0, Math.min(1, (event.clientX - rect.left - 20) / (rect.width - 40))) * (max - min)) * 10) / 10;
        if (value >= start && value <= end) onSeek(value);
        else {
          const length = end - start;
          const nextStart = Math.max(min, Math.min(max - length, value));
          onChange(nextStart, Math.round((nextStart + length) * 10) / 10);
        }
      }}
      onPointerCancel={() => { dragging.current = null; }}
    >
      <div className="absolute inset-x-5 inset-y-1 rounded-md bg-black/45">
        {waveformUrl && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-center bg-no-repeat mix-blend-screen" style={{ backgroundImage: `url("${waveformUrl}")`, backgroundSize: "100% 100%" }} />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-black/60" style={{ width: percent(start) }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 bg-black/60" style={{ width: `${(max - end) / (max - min) * 100}%` }} />
        <div data-handle="body" className="absolute inset-y-0 cursor-grab border-y border-accent bg-accent/10 active:cursor-grabbing" style={{ left: percent(start), right: `${(max - end) / (max - min) * 100}%` }} />
        {onSeek && playhead !== undefined && playhead >= min && playhead <= max && <button type="button" role="slider" data-handle="playhead" disabled={disabled} aria-label="Posición de reproducción" aria-valuemin={start} aria-valuemax={end} aria-valuenow={Math.max(start, Math.min(end, playhead))} onKeyDown={(event) => { const step = event.key === "ArrowRight" || event.key === "ArrowUp" ? 0.1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -0.1 : null; if (step !== null) { event.preventDefault(); onSeek(Math.max(start, Math.min(end, Math.round((playhead + step) * 10) / 10))); } }} className="absolute inset-y-0 z-[3] w-7 -translate-x-1/2 cursor-ew-resize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-2" style={{ left: percent(Math.max(start, Math.min(end, playhead))) }}><span className="pointer-events-none absolute top-2 bottom-2 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-fg-2 shadow-[0_0_0_1px_rgba(0,0,0,0.7)]" /><span className="pointer-events-none absolute top-0.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-card bg-fg-2 shadow-[0_0_0_1px_var(--fg-2),0_2px_5px_rgba(0,0,0,0.5)]" /></button>}
        {(["start", "end"] as const).map((handle) => {
          const value = handle === "start" ? start : end;
          return (
            <button
              key={handle}
              type="button"
              disabled={disabled}
              data-handle={handle}
              role="slider"
              aria-label={handle === "start" ? "Inicio del clip" : "Fin del clip"}
              aria-valuemin={handle === "start" ? earliest : start + minDuration}
              aria-valuemax={handle === "start" ? end - minDuration : latest}
              aria-valuenow={value}
              aria-valuetext={`${Math.floor(value / 60)} minutos ${Number((value % 60).toFixed(1))} segundos`}
              onKeyDown={(event) => keyDown(event, handle)}
              className="absolute top-1/2 flex h-14 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              style={{ left: percent(value), zIndex: 4 }}
            >
              <span className="h-12 w-1.5 rounded-full bg-accent shadow-[0_2px_6px_rgba(0,0,0,0.4)]" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
