"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, AudioLines, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import type { Statistics } from "@/lib/schemas/statistics";
import styles from "./wrapped.module.css";

interface Props { data: Statistics; year: string; label: string }

export function Wrapped({ data, year, label }: Props) {
  const [index, setIndex] = useState(-1);
  const { totals, tracks, artists, genres, peak } = data;
  if (index < 0) return <Button variant="solid" onPress={() => setIndex(0)}>
    <Sparkles size={15} />Ver Ignite Wrapped {year}
  </Button>;
  const slides = [
    ["El año en música", totals.plays.toLocaleString("es"), "reproducciones · " + totals.tracks + " temas diferentes"],
    ...(totals.measured ? [["Tiempo registrado", (totals.ms / 60000).toLocaleString("es", {maximumFractionDigits:1}) + " min",
      "Con medición en " + totals.measured + " de " + totals.plays + " reproducciones"]] : []),
    ["En repetición", tracks[0].name, tracks[0].plays + " reproducciones"],
    ...(artists.length ? [["Artista principal", artists[0].name, "Entre " + totals.artists + " artistas o canales"]] : []),
    ...(genres.length ? [["Género sugerido", genres[0].name, "Según " + genres[0].plays + " títulos con pistas de género"]] : []),
    ["Hora punta", String(peak).padStart(2, "0") + ":00", data.hours[peak ?? 0] + " reproducciones iniciadas a esta hora"],
  ];
  const [caption, headline, note] = slides[index];
  const image = tracks[0].image;
  return <section aria-label="Ignite Wrapped" className="isolate relative overflow-hidden rounded-2xl bg-zinc-950 p-5 text-white sm:p-8">
    {image && <CoverImage src={image} alt="" className="pointer-events-none absolute inset-0 -z-10 size-full scale-125 opacity-25 blur-2xl" />}
    <div className="flex gap-1" aria-hidden>{slides.map(([name], i) =>
      <span key={name} className={"h-1 flex-1 rounded " + (i <= index ? "bg-emerald-400" : "bg-white/25")} />)}</div>
    <p className="mt-4 text-sm font-bold text-emerald-300">Ignite Wrapped {year} · {label}</p>
    <div aria-live="polite" className="flex min-h-64 items-center py-6">
      <div key={index} className={styles.slide + " grid w-full min-w-0 items-center gap-5 sm:grid-cols-[1fr_10rem]"}>
        <div className="min-w-0">
          <p className="text-sm font-medium">{caption}</p>
          <h3 className="my-3 text-3xl font-black leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-5xl">{headline}</h3>
          <p className="text-sm text-white/80">{note}</p>
        </div>
        {image ? <figure className="w-24 -rotate-3 sm:w-40">
          <CoverImage src={image} alt={tracks[0].name} className="aspect-square rounded-xl shadow-xl" />
          <figcaption className="mt-2 truncate text-xs text-white/80">#1 · {tracks[0].name}</figcaption>
        </figure> : <AudioLines size={72} className="text-emerald-400" />}
      </div>
    </div>
    <div className="flex items-center justify-between gap-2">
      <button type="button" className="cursor-pointer py-2 text-sm" onClick={() => setIndex(-1)}>Cerrar resumen</button>
      <div className="flex items-center gap-2 text-xs">
        <button type="button" aria-label="Anterior" className="cursor-pointer rounded-full bg-white/15 p-2 disabled:opacity-30"
          disabled={!index} onClick={() => setIndex(index - 1)}><ArrowLeft size={17} /></button>
        {index + 1} / {slides.length}
        <Button variant="solid" isIconOnly aria-label={index === slides.length - 1 ? "Finalizar" : "Siguiente"}
          onPress={() => setIndex(index === slides.length - 1 ? -1 : index + 1)}><ArrowRight size={17} /></Button>
      </div>
    </div>
  </section>;
}
