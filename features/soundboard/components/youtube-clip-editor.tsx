"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ClipSelection } from "./clip-selection";
import { supabase } from "@/lib/supabase/client";
import { ClipEffects, confirmEffect, speed, type ClipEffect } from "./clip-effects";
import { YoutubeEmbedPreview } from "./youtube-embed-preview";
import { ClipRangeSlider } from "./clip-range-slider";
import { clock } from "./clip-time-field";
import { YoutubeFallbackPreview } from "./youtube-fallback-preview";
import { useYoutubeWaveform } from "./use-youtube-waveform";

export function YoutubeClipEditor({ videoId, duration, preparing, onRangeChange }: { videoId: string; duration: number | null; preparing: boolean; onRangeChange?: (start: number, end: number, valid: boolean, effect: ClipEffect) => void }) {
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(Math.min(10, Math.floor(duration ?? 10)));
  const [viewStart, setViewStart] = useState(0);
  const [zoom, setZoom] = useState(30);
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [playhead, setPlayhead] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [effect, setEffect] = useState<ClipEffect>("original");
  const [canEmbed, setEmbedAvailable] = useState(true);
  const embedAvailable = canEmbed && effect === "original";
  const rate = speed(effect);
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
  const clipDuration = Number((end - start).toFixed(1));
  const valid = clipDuration >= 1 && clipDuration <= 30 && end <= max;
  useEffect(() => { onRangeChange?.(start, end, valid, effect); }, [start, end, valid, effect, onRangeChange]);
  const controlsLocked = preparing || fallbackPreparing || (embedAvailable && !embedReady);
  const previewPlaying = embedAvailable ? embedPlaying : status === "playing";
  const onEmbedReady = useCallback(() => setEmbedReady(true), []);
  const { waveformUrl, waveformStatus, retry } = useYoutubeWaveform(videoId, viewStart, viewEnd, preparing);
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
    if (width !== viewWidth) { setZoom(width); }
    const nextViewStart = Math.max(0, Math.min(max - width, value - Math.max(0, (width - length) / 2)));
    if (nextViewStart !== viewStart) { setViewStart(nextViewStart); }
  };
  const jumpTo = (value: number) => {
    const nextStart = Math.max(0, Math.min(max - 1, value));
    update(nextStart, Math.min(max, nextStart + Math.max(1, Math.min(30, end - start))));
    centerOn(nextStart, Math.min(max, nextStart + Math.max(1, Math.min(30, end - start))) - nextStart);
  };

  const updateEnd = (nextEnd: number) => {
    if (!embedAvailable) stop();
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
    else if (audio.current) audio.current.currentTime = (next - start) / rate;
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
        body: JSON.stringify({ videoId, startSeconds: start, endSeconds: end, effect }),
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
      confirmEffect(response, effect);
      const blob = await response.blob();
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      objectUrl.current = url;
      const player = new Audio(url);
      audio.current = player;
      player.currentTime = playhead >= end - 0.1 ? 0 : Math.max(0, playhead - start) / rate;
      player.ontimeupdate = () => {
        const current = start + player.currentTime * rate;
        setPlayhead(Math.min(current, endRef.current));
        if (current >= endRef.current && effect === "original") stop();
      };
      player.onended = stop;
      player.onerror = () => { stop(); setError("No se pudo reproducir el fragmento."); };
      await player.play();
      if (!request.signal.aborted) setStatus("playing");
    } catch (cause) {
      if (request.signal.aborted) return;
      setError(cause instanceof Error ? cause.message : "No se pudo preparar la vista previa.");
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
        <label htmlFor="clip-video-position" className="mb-1 flex justify-between text-xs text-fg-2">
          <span>Ir a una parte del video</span><span className="tabular-nums">{clock(!embedAvailable && status === "playing" ? playhead : start)}</span>
        </label>
        <input id="clip-video-position" type="range" min="0" max={max - 1} step="1" value={!embedAvailable && status === "playing" ? Math.min(max - 1, playhead) : start} disabled={controlsLocked}
          onChange={(event) => jumpTo(Number(event.target.value))}
          className="ui-target h-7 w-full cursor-pointer accent-accent" />
      </div>
      <ClipSelection start={start} end={end} duration={max} zoom={zoom} rate={rate} onStart={jumpTo}
        locked={controlsLocked || !valid} pending={status === "loading"} playing={previewPlaying}
        toggle={togglePreview} status={waveformStatus} retry={retry}
        onZoom={seconds => {
          setZoom(seconds);
          setViewStart(Math.max(0, Math.min(max - seconds, start - (seconds - clipDuration) / 2)));
        }}
        onEnd={value => {
          const nextEnd = Math.max(1, Math.min(max, value));
          const nextStart = Math.max(0, Math.min(start, nextEnd - 1), nextEnd - 30);
          if (nextStart !== start) update(nextStart, nextEnd);
          else updateEnd(nextEnd);
          centerOn(nextStart, nextEnd - nextStart);
        }}>
        <ClipRangeSlider start={start} end={end} min={viewStart} max={viewEnd} disabled={controlsLocked}
          waveformUrl={waveformUrl} playhead={playhead} onSeek={seekPreview} onChange={(nextStart, nextEnd) => {
            if (nextStart !== start) update(nextStart, nextEnd);
            else updateEnd(nextEnd);
          }} />
      </ClipSelection>
      <ClipEffects value={effect} onChange={next => {
        stop();
        setError(null);
        setEmbedPlaying(false);
        if (next === "original") setEmbedReady(false);
        setEffect(next);
      }} />
      {clipDuration / rate > 30 && <p className="text-xs text-fg-2">El audio procesado se recortará a 30 segundos.</p>}
      {!valid && <p className="text-xs text-danger">El fragmento debe durar entre 1 y 30 segundos.</p>}
      {(preparing || fallbackPreparing) && <p className="text-xs text-fg-3">Preparando el audio para que las vistas previas sean más rápidas…</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
