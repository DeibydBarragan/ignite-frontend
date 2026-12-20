"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CoverImage } from "@/components/ui/cover-image";
import { igniteApi } from "@/lib/ignite-api";
import type { Song } from "@/types/domain";
import { Link2, Search } from "lucide-react";
import type { ClipEffect } from "./clip-effects";
import { YoutubeClipEditor } from "./youtube-clip-editor";
import { supabase } from "@/lib/supabase/client";

interface VideoChoice {
  videoId: string;
  title: string;
  artist: string;
  duration: number | null;
}

export interface YoutubeClipSelection extends VideoChoice { startSeconds: number; endSeconds: number; effect: ClipEffect; rangeValid: boolean }

function videoIdFromUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const id = host === "youtu.be"
      ? url.pathname.slice(1)
      : host === "youtube.com" || host === "m.youtube.com"
        ? url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.startsWith("/shorts/") ? url.pathname.split("/")[2] : null
        : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function formatTime(seconds: number): string {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function YoutubeSoundPicker({ onSelectionChange }: { onSelectionChange: (selection: YoutubeClipSelection | null) => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ query: string; results: Song[]; failed: boolean }>({
    query: "", results: [], failed: false,
  });
  const [selected, setSelected] = useState<VideoChoice | null>(null);
  const [preparing, setPreparing] = useState(false);
  const trimmed = query.trim();
  const isUrl = /^https?:\/\//i.test(trimmed);
  const pastedId = isUrl ? videoIdFromUrl(trimmed) : null;
  const shouldSearch = !isUrl && trimmed.length >= 2 && trimmed.length <= 100;
  const isSearching = shouldSearch && search.query !== trimmed;
  const results = shouldSearch && !isSearching ? search.results.filter((song) =>
    song.source === "youtube" && !song.isLive &&
    Number.isFinite(song.duration) && song.duration >= 1 && videoIdFromUrl(song.url)
  ) : [];
  const handleRangeChange = useCallback((start: number, end: number, valid: boolean, effect: ClipEffect) => {
    if (selected?.duration !== null && selected) onSelectionChange({ ...selected, startSeconds: start, endSeconds: end, rangeValid: valid, effect });
  }, [onSelectionChange, selected]);

  useEffect(() => {
    if (!shouldSearch) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const results = await igniteApi.searchVideos(trimmed, 8);
        if (!cancelled) setSearch({ query: trimmed, results, failed: false });
      } catch {
        if (!cancelled) setSearch({ query: trimmed, results: [], failed: true });
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shouldSearch, trimmed]);

  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  const selectVideo = (video: VideoChoice) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(125000)]);
    setSelected(video);
    onSelectionChange(null);
    setPreparing(true);
    void (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession() as { data: { session: { access_token: string } | null } };
        const headers: Record<string, string> = session ? { Authorization: `Bearer ${session.access_token}` } : {};
        if (signal.aborted) return;
        if (video.duration === null) {
          const response = await fetch(`/api/music/soundboard/clips/youtube/metadata?id=${encodeURIComponent(video.videoId)}`, {
            cache: "no-store", headers, signal,
          });
          if (!response.ok) throw new Error("No se pudo consultar el video.");
          const metadata = await response.json() as { title: string; artist: string; duration: number };
          if (signal.aborted) return;
          const choice = { ...video, ...metadata };
          setSelected((current) => current?.videoId === video.videoId ? choice : current);
        }
        const response = await fetch("/api/music/soundboard/clips/youtube/prepare", {
          method: "POST", cache: "no-store", signal, headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ videoId: video.videoId }),
        });
        if (!response.ok) return;
        const prepared = await response.json() as { duration?: number };
        const duration = prepared.duration;
        if (!signal.aborted && typeof duration === "number" && Number.isFinite(duration) && duration >= 1) {
          setSelected(current => current?.videoId === video.videoId && current.duration !== duration
            ? { ...current, duration } : current);
        }
      } catch {
        // La vista previa también puede iniciar la preparación si falla esta carga anticipada.
      } finally {
        if (!controller.signal.aborted) setPreparing(false);
      }
    })();
  };

  return (
    <div className="space-y-4">
      {!selected && <div>
        <label htmlFor="youtube-sound-search" className="mb-1 block text-xs font-medium text-fg-2">Buscar video o pegar enlace</label>
        <div className="relative">
          {isUrl ? <Link2 size={16} className="absolute left-3 top-3 text-fg-3" /> : <Search size={16} className="absolute left-3 top-3 text-fg-3" />}
          <input
            id="youtube-sound-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar en YouTube o pegar un enlace"
            className="glass-input w-full py-2.5 pl-10 pr-3 text-sm text-fg placeholder:text-fg-3"
          />
        </div>
        {isUrl && !pastedId && <p className="mt-2 text-xs text-danger">Usa un enlace de video de YouTube, no de una playlist.</p>}
        {trimmed.length > 100 && <p className="mt-2 text-xs text-danger">La búsqueda admite hasta 100 caracteres.</p>}
      </div>}

      {pastedId && !selected && (
        <button
          type="button"
          onClick={() => selectVideo({ videoId: pastedId, title: `Video ${pastedId}`, artist: "YouTube", duration: null })}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-line bg-raised p-2 text-left hover:border-accent"
        >
          <CoverImage src={`https://i.ytimg.com/vi/${pastedId}/hqdefault.jpg`} alt="Miniatura del video" sizes="80px" className="h-12 w-20 shrink-0 rounded-md" />
          <span className="min-w-0 flex-1 text-sm text-fg">Seleccionar video del enlace</span>
        </button>
      )}

      {shouldSearch && !selected && (
        <div aria-live="polite" className="space-y-1">
          {isSearching && <p className="py-2 text-xs text-fg-3">Buscando videos…</p>}
          {!isSearching && search.failed && <p className="py-2 text-xs text-danger">No se pudo buscar. Inténtalo de nuevo.</p>}
          {!isSearching && !search.failed && results.length === 0 && <p className="py-2 text-xs text-fg-3">No se encontraron videos. Prueba con otro nombre.</p>}
          {results.map((song) => {
            const id = videoIdFromUrl(song.url);
            if (!id) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectVideo({ videoId: id, title: song.title, artist: song.artist, duration: song.duration })}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left hover:bg-raised"
              >
                <CoverImage src={song.coverUrl || song.albumArt} alt="" sizes="80px" className="h-12 w-20 shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-fg">{song.title}</span>
                  <span className="block truncate text-xs text-fg-3">{song.artist} · {formatTime(song.duration)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium text-fg">{selected.title}</p>
              <p className="text-xs text-fg-3">{selected.artist}{selected.duration !== null ? ` · ${formatTime(selected.duration)}` : ""}</p>
            </div>
            <button type="button" onClick={() => { pending.current?.abort(); setSelected(null); onSelectionChange(null); }} className="shrink-0 cursor-pointer text-xs text-accent hover:underline">Cambiar video</button>
          </div>
          {selected.duration !== null ? (
            <YoutubeClipEditor key={selected.videoId} videoId={selected.videoId} duration={selected.duration} preparing={preparing} onRangeChange={handleRangeChange} />
          ) : preparing ? <p role="status">Consultando el video…</p> : (
            <p role="alert">No se pudo consultar el video. <button type="button" className="text-accent underline" onClick={() => selectVideo(selected)}>Reintentar</button></p>
          )}
        </div>
      )}
    </div>
  );
}
