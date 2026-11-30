"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { ClipRangeSlider } from "./clip-range-slider";
import { Skeleton } from "@/components/ui/skeleton";

export type LocalAudioSelection = { buffer: AudioBuffer; start: number; end: number };

export function AudioEditorSkeleton() {
  return <div role="status" aria-label="Preparando editor de audio" className="mt-5 space-y-3 border-t border-line pt-5">
    <div className="flex items-center justify-between"><Skeleton className="h-4 w-36" /><Skeleton className="h-8 w-8" /></div>
    <Skeleton className="h-4 w-44" />
    <Skeleton className="h-3 w-full" />
    <div className="rounded-xl border border-line bg-raised/40 p-3"><Skeleton className="mb-3 h-4 w-48" /><Skeleton className="h-24 w-full" /><div className="mt-3 flex justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-20" /></div></div>
  </div>;
}

function time(value: number) {
  const tenths = Math.round(value * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}${tenths % 10 ? `.${tenths % 10}` : ""}`;
}

function waveform(buffer: AudioBuffer, from: number, to: number) {
  const samples = buffer.getChannelData(0);
  const bars = 240;
  const start = Math.floor(from * buffer.sampleRate);
  const end = Math.min(samples.length, Math.ceil(to * buffer.sampleRate));
  const step = Math.max(1, Math.floor((end - start) / bars));
  const values = Array.from({ length: bars }, (_, index) => {
    const first = start + index * step;
    let peak = 0;
    for (let i = first; i < Math.min(end, first + step); i += Math.max(1, Math.floor(step / 32))) peak = Math.max(peak, Math.abs(samples[i]));
    return peak;
  });
  const peak = Math.max(0.05, ...values);
  const lines = values.map((value, index) => {
    const height = Math.max(2, Math.sqrt(value / peak) * 68);
    return `<rect x="${index * 5}" y="${(80 - height) / 2}" width="3" height="${height}" rx="1.5"/>`;
  }).join("");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 80" preserveAspectRatio="none"><g fill="#20d66b">${lines}</g></svg>`)}`;
}

export function LocalAudioEditor({ file, onChange, onEdited }: { file: File; onChange: (selection: LocalAudioSelection | null) => void; onEdited?: () => void }) {
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(10);
  const [viewStart, setViewStart] = useState(0);
  const [zoom, setZoom] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const player = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  const endRef = useRef(end);
  const startRef = useRef(start);
  const duration = buffer?.duration ?? 0;
  const minDuration = duration < 1 ? 0.1 : 1;
  const viewWidth = Math.min(duration, zoom);
  const viewEnd = Math.min(duration, viewStart + viewWidth);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const context = new AudioContext();
        try {
          const decoded = await context.decodeAudioData(await file.arrayBuffer());
          if (cancelled) return;
          if (decoded.duration < 0.1) throw new Error("El archivo es demasiado corto para seleccionar un fragmento.");
          setBuffer(decoded);
          setStart(0);
          startRef.current = 0;
          const initialEnd = Math.min(10, decoded.duration);
          setEnd(initialEnd);
          endRef.current = initialEnd;
          onChange({ buffer: decoded, start: 0, end: initialEnd });
        } finally { await context.close(); }
      } catch (cause) {
        if (!cancelled) { setError(cause instanceof Error && cause.message.includes("demasiado corto") ? cause.message : "No se pudo preparar la forma de onda. Puedes reemplazar el archivo o usar YouTube."); onChange(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [file, onChange]);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    url.current = objectUrl;
    const audio = new Audio(objectUrl);
    player.current = audio;
    audio.ontimeupdate = () => {
      setPlayhead(audio.currentTime);
      if (audio.currentTime >= endRef.current) { audio.pause(); setPlaying(false); setPlayhead(startRef.current); }
    };
    audio.onended = () => { setPlaying(false); setPlayhead(startRef.current); };
    return () => { audio.pause(); player.current = null; URL.revokeObjectURL(objectUrl); url.current = null; };
  }, [file]);

  const change = (nextStart: number, nextEnd: number) => {
    if (!buffer) return;
    const roundedStart = Math.round(nextStart * 10) / 10;
    const roundedEnd = Math.round(nextEnd * 10) / 10;
    if (roundedStart !== start) { player.current?.pause(); setPlaying(false); }
    if (roundedStart !== start) setPlayhead(roundedStart);
    setStart(roundedStart);
    startRef.current = roundedStart;
    setEnd(roundedEnd);
    endRef.current = roundedEnd;
    onEdited?.();
    onChange({ buffer, start: roundedStart, end: roundedEnd });
  };

  const jump = (value: number) => {
    const next = Math.max(0, Math.min(duration - minDuration, value));
    change(next, Math.min(duration, next + Math.min(30, end - start)));
    setViewStart(Math.max(0, Math.min(duration - viewWidth, next - Math.max(0, (viewWidth - (end - start)) / 2))));
  };

  const toggle = async () => {
    const audio = player.current;
    if (!audio || !buffer) return;
    if (playing) { audio.pause(); setPlaying(false); return; }
    audio.currentTime = playhead >= end - 0.1 ? start : Math.max(start, playhead);
    try { await audio.play(); setPlaying(true); } catch { setError("No se pudo reproducir el archivo."); }
  };
  const seek = (value: number) => {
    const next = Math.round(Math.max(start, Math.min(end, value)) * 10) / 10;
    setPlayhead(next);
    if (player.current) player.current.currentTime = next;
  };

  if (error) return <div role="alert" className="mt-5 border-t border-line pt-5"><div className="rounded-xl border border-line bg-raised/60 px-4 py-3"><p className="text-sm font-medium text-fg">No se puede mostrar la onda de este audio</p><p className="mt-1 text-xs leading-relaxed text-fg-2">{error}</p></div></div>;
  if (!buffer) return <AudioEditorSkeleton />;

  return <div className="space-y-3 border-t border-line pt-4">
    <div className="flex items-center justify-between text-xs text-fg-2">
      <span>Selecciona el fragmento</span>
      <div className="flex items-center gap-2"><span>{time(end - start)} de audio</span><button type="button" onClick={() => void toggle()} aria-label={playing ? "Pausar fragmento" : "Reproducir fragmento"} title={playing ? "Pausar fragmento" : "Reproducir fragmento"} className="glass-btn flex h-8 w-8 items-center justify-center p-0 text-fg">{playing ? <Pause size={14} /> : <Play size={14} />}</button></div>
    </div>
    <label className="block text-xs text-fg-2" htmlFor="file-video-position">Ir a una parte del audio <span className="float-right tabular-nums">{time(playing ? playhead : start)} / {time(duration)}</span></label>
    <input id="file-video-position" type="range" min={0} max={Math.max(0, duration - minDuration)} step={0.1} value={playing ? Math.min(Math.max(0, duration - minDuration), playhead) : start} onChange={(event) => jump(Number(event.target.value))} className="h-5 w-full cursor-pointer accent-accent" />
    <div className="rounded-xl border border-line bg-raised/40 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2 text-xs text-fg-2"><span>Arrastra el clip o ajusta sus extremos</span>{duration > 30 && <div className="flex gap-1">{([15, 30, 60] as const).map((seconds) => <button key={seconds} type="button" disabled={end - start > seconds} aria-label={`Mostrar ${seconds} segundos`} aria-pressed={zoom === seconds} onClick={() => { setZoom(seconds); setViewStart(Math.max(0, Math.min(duration - seconds, start - Math.max(0, (seconds - (end - start)) / 2)))); }} className={`rounded px-1.5 py-1 disabled:opacity-40 ${zoom === seconds ? "bg-accent/15 text-accent" : "hover:text-fg"}`}>{seconds} s</button>)}</div>}</div>
      <ClipRangeSlider start={start} end={end} min={viewStart} max={viewEnd} minDuration={minDuration} onChange={change} onSeek={seek} waveformUrl={waveform(buffer, viewStart, viewEnd)} playhead={playhead} />
      <div className="flex justify-between text-xs tabular-nums text-fg-2"><span>Inicio {time(start)}</span><span>Fin {time(end)}</span></div>
    </div>
  </div>;
}

export async function trimLocalAudio(selection: LocalAudioSelection, name: string): Promise<File> {
  const sampleRate = 32000;
  const frames = Math.ceil((selection.end - selection.start) * sampleRate);
  const context = new OfflineAudioContext(1, frames, sampleRate);
  const source = context.createBufferSource();
  source.buffer = selection.buffer;
  source.connect(context.destination);
  source.start(0, selection.start, selection.end - selection.start);
  const rendered = await context.startRendering();
  const samples = rendered.getChannelData(0);
  const output = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(output);
  const write = (at: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  write(0, "RIFF"); view.setUint32(4, output.byteLength - 8, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => view.setInt16(44 + index * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 32767), true));
  return new File([output], `${name.replace(/[^\p{L}\p{N}-]+/gu, "-")}.wav`, { type: "audio/wav" });
}
