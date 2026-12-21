"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { usePlaybackControls } from "@/hooks/use-playback-controls";
import { AUDIO_FILTERS, AUDIO_FILTER_LABELS } from "@/lib/audio-filters";
import { SlidersHorizontal, Check } from "lucide-react";

export function PlayerFxButton() {
  const currentFilter = usePlayerStore((s) => s.activeFilter);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const { setFilter } = usePlaybackControls();

  const [isFxOpen, setIsFxOpen] = useState(false);
  const [fxCoords, setFxCoords] = useState<{ bottom: number; right: number } | null>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const fxButtonRef = useRef<HTMLButtonElement>(null);

  const updateFxCoords = useCallback(() => {
    if (!fxButtonRef.current) return;
    const rect = fxButtonRef.current.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    setFxCoords({
      bottom: vh - rect.top + 8,
      right: Math.max(8, Math.min(vw - 200, vw - rect.right)),
    });
  }, []);

  const toggleFx = () => {
    if (!isFxOpen) {
      updateFxCoords();
      setIsFxOpen(true);
    } else {
      setIsFxOpen(false);
    }
  };

  useEffect(() => {
    if (!isFxOpen) return;
    resetRef.current?.focus({ preventScroll: true });
    const handleScrollOrResize = () => updateFxCoords();
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsFxOpen(false);
      fxButtonRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isFxOpen, updateFxCoords]);

  return (
    <div className="relative">
      <button
        ref={fxButtonRef}
        aria-expanded={isFxOpen} aria-label="Efectos de audio"
        onClick={toggleFx}
        disabled={isPlayerBusy}
        title={currentFilter ? `Filtro: ${AUDIO_FILTER_LABELS[currentFilter as keyof typeof AUDIO_FILTER_LABELS] ?? currentFilter}` : "Efectos de audio (8D, bassboost...)"}
        className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 ${
          currentFilter
            ? "text-accent bg-accent-soft"
            : "text-fg-2 hover:text-fg hover:bg-raised"
        }`}
      >
        <SlidersHorizontal size={14} strokeWidth={1.5} />
        <span className="hidden xl:inline">{currentFilter ? (AUDIO_FILTER_LABELS[currentFilter as keyof typeof AUDIO_FILTER_LABELS] ?? currentFilter) : "FX"}</span>
      </button>

      {isFxOpen && fxCoords && typeof document !== "undefined" &&
        createPortal(
          <>
            <div className="fixed inset-0 z-(--z-popover-scrim)" onClick={() => setIsFxOpen(false)} aria-hidden="true" />
            <div
              role="group" aria-label="Elegir efecto"
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setIsFxOpen(false);
              }}
              style={{
                position: "fixed",
                bottom: `${fxCoords.bottom}px`,
                right: `${fxCoords.right}px`,
                maxHeight: `min(16rem, calc(100dvh - ${fxCoords.bottom + 8}px))`,
              }}
              className="glass-dropdown w-48 p-1.5 z-(--z-popover) max-h-64 overflow-y-auto custom-scrollbar glass-modal-enter space-y-0.5"
            >
              <button ref={resetRef} aria-pressed={!currentFilter}
                onClick={() => {
                  setFilter("none");
                  fxButtonRef.current?.focus({ preventScroll: true });
                  setIsFxOpen(false);
                }}
                className={`ui-target w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  !currentFilter
                    ? "bg-accent-soft text-accent font-medium"
                    : "text-fg-2 hover:text-fg hover:bg-raised"
                }`}
              >
                <span>Sin filtro</span>
                {!currentFilter && <Check size={13} strokeWidth={1.5} className="text-accent" />}
              </button>
              {AUDIO_FILTERS.map((name) => {
                const isActive = currentFilter === name;
                return (
                  <button
                    key={name} aria-pressed={isActive}
                    onClick={() => {
                      setFilter(name);
                      fxButtonRef.current?.focus({ preventScroll: true });
                      setIsFxOpen(false);
                    }}
                    className={`ui-target w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isActive
                        ? "bg-accent-soft text-accent font-medium"
                        : "text-fg-2 hover:text-fg hover:bg-raised"
                    }`}
                  >
                    <span>{AUDIO_FILTER_LABELS[name]}</span>
                    {isActive && <Check size={13} strokeWidth={1.5} className="text-accent" />}
                  </button>
                );
              })}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
