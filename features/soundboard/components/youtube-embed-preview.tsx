"use client";

import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface Player {
  cueVideoById: (value: { videoId: string; startSeconds: number; endSeconds: number }) => void;
  loadVideoById: (value: { videoId: string; startSeconds: number; endSeconds: number }) => void;
  stopVideo: () => void;
  getCurrentTime: () => number;
  seekTo: (time: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface PlayerApi {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    playerVars: { playsinline: number; origin: string; controls: number; rel: number; modestbranding: number; iv_load_policy: number };
    events: {
      onReady: (event: { target: Player }) => void;
      onStateChange: (event: { data: number }) => void;
      onError: (event: { data: number }) => void;
    };
  }) => Player;
}

declare global {
  interface Window {
    YT?: PlayerApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loader: Promise<PlayerApi> | null = null;

function loadApi(): Promise<PlayerApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (loader) return loader;
  loader = new Promise<PlayerApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => reject(new Error("YouTube no respondió"));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loader = null;
    throw error;
  });
  return loader;
}

export function YoutubeEmbedPreview({ videoId, start, end, playhead, onBlocked, onReady, onPlaybackTime, onPlayingChange, toggleRef, seekRef }: {
  videoId: string;
  start: number;
  end: number;
  playhead: number;
  onBlocked: () => void;
  onReady: () => void;
  onPlaybackTime: (time: number) => void;
  onPlayingChange: (playing: boolean) => void;
  toggleRef: React.MutableRefObject<(() => void) | null>;
  seekRef: React.MutableRefObject<((time: number) => void) | null>;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const range = useRef({ start, end });
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const lastStart = useRef(start);

  useEffect(() => {
    let cancelled = false;
    let instance: Player | null = null;
    const timeout = window.setTimeout(() => { if (!cancelled) onBlocked(); }, 12000);
    loadApi().then((api) => {
      if (cancelled || !holder.current) return;
      instance = new api.Player(holder.current, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, origin: window.location.origin, controls: 0, rel: 0, modestbranding: 1, iv_load_policy: 3 },
        events: {
          onReady: ({ target }) => {
            if (cancelled) return;
            player.current = target;
            target.cueVideoById({ videoId, startSeconds: range.current.start, endSeconds: range.current.end });
          },
          onStateChange: ({ data }) => {
            if (cancelled) return;
            if (data === 0) onPlaybackTime(range.current.start);
            if (data === 5 || data === 1 || data === 2) {
              window.clearTimeout(timeout);
              setReady(true);
              onReady();
            }
            const isPlaying = data === 1;
            playingRef.current = isPlaying;
            setPlaying(isPlaying);
            onPlayingChange(isPlaying);
          },
          onError: () => { if (!cancelled) { window.clearTimeout(timeout); onBlocked(); } },
        },
      });
    }).catch(() => { if (!cancelled) onBlocked(); });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      player.current = null;
      instance?.destroy();
    };
  }, [videoId, onBlocked, onReady, onPlayingChange, onPlaybackTime]);

  useEffect(() => {
    range.current = { start, end };
    if (lastStart.current !== start) {
      lastStart.current = start;
      player.current?.cueVideoById({ videoId, startSeconds: start, endSeconds: end });
    }
  }, [videoId, start, end]);

  const toggle = () => {
    if (!player.current) return;
    if (playing) {
      player.current.stopVideo();
      setPlaying(false);
      playingRef.current = false;
      onPlayingChange(false);
    } else {
      player.current.loadVideoById({ videoId, startSeconds: playhead >= end - 0.1 ? start : Math.max(start, playhead), endSeconds: end });
    }
  };

  useEffect(() => {
    toggleRef.current = toggle;
    seekRef.current = (time) => player.current?.seekTo(time, true);
    return () => { toggleRef.current = null; seekRef.current = null; };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = player.current;
      if (!current || !playingRef.current) return;
      const time = current.getCurrentTime();
      onPlaybackTime(time);
      if (time >= range.current.end) {
        current.stopVideo();
        onPlaybackTime(range.current.start);
        playingRef.current = false;
        setPlaying(false);
        onPlayingChange(false);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [onPlaybackTime, onPlayingChange]);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video min-h-50 overflow-hidden rounded-lg bg-black">
        <div ref={holder} className="h-full w-full" />
        {!ready && <div role="status" aria-label="Cargando vista previa del video" className="absolute inset-0 flex flex-col justify-between bg-raised p-5">
          <Skeleton className="h-5 w-2/5 rounded-md" />
          <Skeleton className="mx-auto h-12 w-12 rounded-full" />
          <Skeleton className="h-2 w-full rounded-md" />
        </div>}
      </div>
    </div>
  );
}
