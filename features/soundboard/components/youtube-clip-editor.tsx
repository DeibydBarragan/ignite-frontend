"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { YoutubeEmbedPreview } from "./youtube-embed-preview";
import { ClipRangeSlider } from "./clip-range-slider";
import { Skeleton } from "@/components/ui/skeleton";
import { clock, TimeField } from "./clip-time-field";
import { YoutubeFallbackPreview } from "./youtube-fallback-preview";
export function YoutubeClipEditor({ videoId, duration, preparing, onRangeChange }: { videoId: string; duration: number | null; preparing: boolean; onRangeChange?: (start: number, end: number, valid: boolean) => void }) {
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(Math.min(10, Math.floor(duration ?? 10)));
  const [viewStart, setViewStart] = useState(0);
  const [zoom, setZoom] = useState(30);
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [playhead, setPlayhead] = useState(0);
  const [waveformUrl, setWaveformUrl] = useState<string | null>(null);
  const [waveformStatus, setWaveformStatus] = useState<"loading" | "ready" | "error">("loading");
  const [waveformRetry, setWaveformRetry] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [embedAvailable, setEmbedAvailable] = useState(true);
  const [embedReady, setEmbedReady] = useState(false);
  const [embedPlaying, setEmbedPlaying] = useState(false);
  const [fallbackPreparing, setFallbackPreparing] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const embedToggle = useRef<(() => void) | null>(null);
  const embedSeek = useRef<((time: number) => void) | null>(null);
  const objectUrl = useRef<string | null>(null);
  const endRef = useRef(end);
  const max = Math.max(1, Math.floor(duration ?? 600));
  const viewWidth = Math.min(zoom, max);
  const viewEnd = Math.min(max, viewStart + viewWidth);
  const valid = end - start >= 1 && end - start <= 30 && end <= max;
  const clipDuration = Number((end - start).toFixed(1));
  useEffect(() => { onRangeChange?.(start, end, valid); }, [start, end, valid, onRangeChange]);
  const controlsLocked = preparing || fallbackPreparing || (embedAvailable && !embedReady);
  const previewPlaying = embedAvailable ? embedPlaying : status === "playing";
  const onEmbedReady = useCallback(() => setEmbedReady(true), []);
  useEffect(() => {
    let cancelled = false;
    let imageUrl: string | null = null;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          setWaveformStatus("loading");
          const { data: { session } } = await supabase.auth.getSession();
          if (!session || cancelled) { if (!cancelled) setWaveformStatus("error"); return; }
          const query = new URLSearchParams({ id: videoId, start: String(viewStart), end: String(viewEnd) });
          const response = await fetch(`/api/music/soundboard/clips/youtube/waveform?${query}`, {
            headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store",
          });
          if (!response.ok || !response.headers.get("content-type")?.includes("image/png")) { if (!cancelled) setWaveformStatus("error"); return; }
          const blob = await response.blob();
          if (cancelled) return;
          if (!blob.size) { setWaveformStatus("error"); return; }
          imageUrl = URL.createObjectURL(blob);
          setWaveformUrl(imageUrl);
          setWaveformStatus("ready");
        } catch {
          if (!cancelled) setWaveformStatus("error");
        }
      })();
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [videoId, viewStart, viewEnd, waveformRetry]);
  const onEmbedBlocked = useCallback(() => {
    setEmbedAvailable(false);
    setFallbackPreparing(true);
    void (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        await fetch("/api/music/soundboard/clips/youtube/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ videoId }),
          cache: "no-store",
        });
      } catch {
        // El botón de vista previa vuelve a solicitar el clip si falla la precarga.
      } finally {
        setFallbackPreparing(false);
      }
    })();
  }, [videoId]);
  const stop = () => {
    controller.current?.abort();
    controller.current = null;
    audio.current?.pause();
    audio.current = null;
    setPlayhead(start);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setStatus("idle");
  };
  useEffect(() => () => {
    controller.current?.abort();
    audio.current?.pause();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  const update = (nextStart: number, nextEnd: number) => {
    stop();
    setPlayhead(nextStart);
    setError(null);
    endRef.current = nextEnd;
    setStart(nextStart);
    setEnd(nextEnd);
  };

  const centerOn = (value: number, length = end - start) => {
    const width = Math.min(length > zoom ? (length <= 30 ? 30 : 60) : zoom, max);
    if (width !== viewWidth) { setZoom(width); setWaveformUrl(null); setWaveformStatus("loading"); }
    const nextViewStart = Math.max(0, Math.min(max - width, value - Math.max(0, (width - length) / 2)));
    if (nextViewStart !== viewStart) { setWaveformUrl(null); setWaveformStatus("loading"); setViewStart(nextViewStart); }
  };
  const jumpTo = (value: number) => {
    const nextStart = Math.max(0, Math.min(max - 1, value));
    update(nextStart, Math.min(max, nextStart + Math.max(1, Math.min(30, end - start))));
    centerOn(nextStart, Math.min(max, nextStart + Math.max(1, Math.min(30, end - start))) - nextStart);
  };

  const updateEnd = (nextEnd: number) => {
    setError(null);
    endRef.current = nextEnd;
    setEnd(nextEnd);
  };

  const onPlaybackTime = useCallback((time: number) => setPlayhead(time), []);
  const onEmbedPlayingChange = useCallback((playing: boolean) => setEmbedPlaying(playing), []);
  const togglePreview = () => {
    if (embedAvailable) embedToggle.current?.();
    else void preview();
  };
  const seekPreview = (time: number) => {
    const next = Math.round(Math.max(start, Math.min(end, time)) * 10) / 10;
    setPlayhead(next);
    if (embedAvailable) embedSeek.current?.(next);
    else if (audio.current) audio.current.currentTime = next - start;
  };

  const preview = async () => {
    if (status !== "idle") { stop(); return; }
    if (!valid) return;
    setStatus("loading");
    setError(null);
    const request = new AbortController();
    controller.current = request;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sesión no disponible");
      const response = await fetch("/api/music/soundboard/clips/youtube/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ videoId, startSeconds: start, endSeconds: end }),
        signal: request.signal,
        cache: "no-store",
      });
      if (!response.ok) {
        const message = response.status === 401 ? "La sesión ha caducado. Vuelve a iniciar sesión."
          : response.status === 404 ? "El bot de música necesita actualizarse para generar clips."
          : response.status >= 500 ? "El bot de música no está disponible para generar el clip."
          : "No se pudo extraer el audio de este video.";
        throw new Error(message);
      }
      const blob = await response.blob();
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      objectUrl.current = url;
      const player = new Audio(url);
      audio.current = player;
      player.currentTime = playhead >= end - 0.1 ? 0 : Math.max(0, playhead - start);
      player.ontimeupdate = () => {
        const current = start + player.currentTime;
        setPlayhead(current);
        if (current >= endRef.current) stop();
      };
      player.onended = stop;
      player.onerror = () => { stop(); setError("No se pudo reproducir el fragmento."); };
      await player.play();
      if (!request.signal.aborted) setStatus("playing");
    } catch (cause) {
      if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : "No se pudo preparar la vista previa.");
      stop();
    }
  };

  return (
    <div className="space-y-4">
      {embedAvailable ? (
        <YoutubeEmbedPreview videoId={videoId} start={start} end={end} playhead={playhead} onBlocked={onEmbedBlocked} onReady={onEmbedReady} onPlaybackTime={onPlaybackTime} onPlayingChange={onEmbedPlayingChange} toggleRef={embedToggle} seekRef={embedSeek} />
      ) : (
        <YoutubeFallbackPreview videoId={videoId} preparing={fallbackPreparing} />
      )}
      <div>
        <div className="mb-3 flex items-center justify-between gap-3 text-xs text-fg-2">
          <span>Selecciona el fragmento</span>
          <div className="flex items-center gap-2">
            <span className="tabular-nums">{clipDuration} s de audio</span>
            <button type="button" onClick={togglePreview} disabled={!valid || controlsLocked || status === "loading"} aria-label={status === "loading" ? "Preparando vista previa" : previewPlaying ? "Detener vista previa" : "Reproducir fragmento"} title={status === "loading" ? "Preparando vista previa" : previewPlaying ? "Detener vista previa" : "Reproducir fragmento"} className="glass-btn flex h-8 w-8 shrink-0 items-center justify-center p-0 text-fg disabled:opacity-50">
              {status === "loading" ? <Loader2 size={14} className="animate-spin" /> : previewPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
          </div>
        </div>
        <div className="mb-3">
          <label htmlFor="clip-video-position" className="mb-1 flex justify-between text-xs text-fg-2">
            <span>Ir a una parte del video</span><span className="tabular-nums">{clock(!embedAvailable && status === "playing" ? playhead : start)}</span>
          </label>
          <input id="clip-video-position" type="range" min="0" max={max - 1} step="1" value={!embedAvailable && status === "playing" ? Math.min(max - 1, playhead) : start} disabled={controlsLocked}
            onChange={(event) => jumpTo(Number(event.target.value))}
            className="h-6 w-full cursor-pointer accent-accent" />
        </div>
        <div className="rounded-xl border border-line bg-raised/40 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-fg-2">
            <span>Arrastra el clip o ajusta sus extremos</span>
            {max > 30 && <div className="flex shrink-0 gap-1" aria-label="Ampliación de la onda">
              {([15, 30, 60] as const).map((seconds) => <button key={seconds} type="button" disabled={controlsLocked || clipDuration > seconds} aria-label={`Mostrar ${seconds} segundos`} aria-pressed={zoom === seconds} onClick={() => { if (zoom !== seconds) { setWaveformUrl(null); setWaveformStatus("loading"); setZoom(seconds); setViewStart(Math.max(0, Math.min(max - seconds, start - Math.max(0, (seconds - clipDuration) / 2)))); } }} className={`rounded px-1.5 py-1 tabular-nums disabled:opacity-40 ${zoom === seconds ? "bg-accent/15 text-accent" : "text-fg-2 hover:text-fg"}`}>{seconds} s</button>)}
            </div>}
          </div>
          {waveformStatus === "loading" ? <div role="status" aria-label="Cargando forma de onda" className="mt-3 space-y-3"><Skeleton className="h-24 w-full" /><div className="flex justify-between"><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-20" /></div></div> : <>
          {waveformStatus === "error" && <div role="alert" className="mt-3 rounded-lg border border-line bg-raised/60 px-3 py-2 text-xs text-fg-2">No se pudo cargar la onda. <button type="button" onClick={() => { setWaveformStatus("loading"); setWaveformRetry((value) => value + 1); }} className="font-medium text-accent underline underline-offset-2">Reintentar</button></div>}
          <ClipRangeSlider start={start} end={end} min={viewStart} max={viewEnd} disabled={controlsLocked} waveformUrl={waveformUrl} playhead={playhead} onSeek={seekPreview} onChange={(nextStart, nextEnd) => {
            if (nextStart !== start) update(nextStart, Math.min(nextEnd, nextStart + 30));
            else updateEnd(nextEnd);
          }} />
          <div className="flex justify-between gap-3">
            <TimeField label="Inicio" value={start} disabled={controlsLocked} onCommit={jumpTo} />
            <TimeField label="Fin" value={end} disabled={controlsLocked} onCommit={(value) => {
              const nextEnd = Math.max(1, Math.min(max, value));
              const nextStart = Math.max(0, Math.min(start, nextEnd - 1), nextEnd - 30);
              if (nextStart !== start) update(nextStart, nextEnd);
              else updateEnd(nextEnd);
              centerOn(nextStart, nextEnd - nextStart);
            }} />
          </div>
          </>}
        </div>
      </div>
      {!valid && <p className="text-xs text-danger">El fragmento debe durar entre 1 y 30 segundos.</p>}
      {(preparing || fallbackPreparing) && <p className="text-xs text-fg-3">Preparando el audio para que las vistas previas sean más rápidas…</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
