"use client";

import { useState } from "react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { formatDuration } from "@/lib/formatters";

export interface ScrubberTimelineProps {
  onSeek: (seconds: number) => void;
}

export function ScrubberTimeline({ onSeek }: ScrubberTimelineProps) {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.currentSong?.duration || 180);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const [draftTime, setDraftTime] = useState(currentTime);
  const [isSeeking, setIsSeeking] = useState(false);

  const displayedTime = isSeeking ? draftTime : currentTime;
  const progressPercent = Math.min(100, Math.max(0, (displayedTime / duration) * 100));

  const commitSeek = () => {
    if (!isSeeking) return;
    setIsSeeking(false);
    void onSeek(draftTime);
  };

  return (
    <div className="w-full flex items-center gap-2.5 text-xs font-mono tabular-nums text-fg-3">
      <span className="w-9 text-right font-medium">
        {formatDuration(displayedTime)}
      </span>

      <div className="relative flex-1 group flex items-center">
        <input
          type="range"
          min={0}
          max={duration}
          value={displayedTime}
          disabled={isPlayerBusy}
          onPointerDown={() => {
            setDraftTime(currentTime);
            setIsSeeking(true);
          }}
          onChange={(e) => {
            setDraftTime(Number(e.target.value));
            setIsSeeking(true);
          }}
          onPointerUp={commitSeek}
          onKeyDown={() => {
            setDraftTime(currentTime);
            setIsSeeking(true);
          }}
          onKeyUp={commitSeek}
          onBlur={commitSeek}
          aria-label="Progreso de la pista"
          className={`w-full h-1.5 rounded-full appearance-none accent-accent ${
            isPlayerBusy ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
          }`}
          style={{
            background: `linear-gradient(to right, var(--accent) ${progressPercent}%, color-mix(in srgb, var(--fg) 15%, transparent) ${progressPercent}%)`,
          }}
        />
      </div>

      <span className="w-9 text-left font-medium">
        {formatDuration(duration)}
      </span>
    </div>
  );
}
