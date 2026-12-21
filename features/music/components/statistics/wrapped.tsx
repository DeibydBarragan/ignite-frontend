"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, AudioLines, Check, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import type { Statistics } from "@/lib/schemas/statistics";

interface Props { data: Statistics; year: string; label: string }

export function Wrapped({ data, year, label }: Props) {
  const [index, setIndex] = useState(-1);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  const visible = index >= 0;
  useLayoutEffect(() => {
    if (visible) {
      opened.current = true;
      panel.current?.focus({preventScroll:true});
      panel.current?.scrollIntoView({block:"nearest"});
    } else if (opened.current) {
      opened.current = false;
      opener.current?.querySelector("button")?.focus();
    }
  }, [visible]);

  if (!visible) return <div ref={opener}>
    <Button variant="solid" className="max-sm:w-full" size="md" onPress={() => setIndex(0)}>
      <Sparkles size={16} />Ver Ignite Wrapped {year}
    </Button>
  </div>;

  const { totals, tracks, artists, genres, peak } = data;
  const top = tracks[0];
  const slides = [
    ["El año en música", totals.plays.toLocaleString("es"), (totals.plays === 1 ? "reproducción · " : "reproducciones · ") + totals.tracks + (totals.tracks === 1 ? " tema diferente" : " temas diferentes")],
    ...(totals.measured ? [["Tiempo registrado", (totals.ms / 60000).toLocaleString("es", {maximumFractionDigits:1}) + " min",
      "Con medición en " + totals.measured + " de " + totals.plays + " reproducciones"]] : []),
    ...(top ? [["En repetición", top.name, top.plays + (top.plays === 1 ? " reproducción" : " reproducciones")]] : []),
    ...(artists.length ? [["Artista principal", artists[0].name, totals.artists === 1 ? "Un artista o canal" : "Entre " + totals.artists + " artistas o canales"]] : []),
    ...(genres.length ? [["Género sugerido", genres[0].name, "Según " + genres[0].plays + " títulos con pistas de género"]] : []),
    ...(peak === null ? [] : [["Hora punta", String(peak).padStart(2, "0") + ":00", data.hours[peak] === 1 ? "Una reproducción iniciada a esta hora" : data.hours[peak] + " reproducciones iniciadas a esta hora"]]),
  ];
  const [caption, headline, note] = slides[index];
  const last = index === slides.length - 1;
  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") setIndex(-1);
    else if (event.key === "ArrowLeft") setIndex(Math.max(0, index - 1));
    else if (event.key === "ArrowRight") setIndex(Math.min(slides.length - 1, index + 1));
    else return;
    event.preventDefault();
  }
  const control = "ui-tool grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-white/15 hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-35";
  return <section ref={panel} tabIndex={-1} aria-label="Ignite Wrapped" onKeyDown={navigate}
    className="isolate relative overflow-hidden rounded-2xl bg-zinc-950 p-4 text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 sm:p-6">
    {top?.image && <div className="pointer-events-none absolute inset-0 -z-10 scale-125 opacity-25 blur-2xl" aria-hidden>
      <CoverImage src={top.image} alt="" className="size-full" />
    </div>}
    <div className="flex items-center justify-between gap-2">
      <div className="text-sm font-bold text-emerald-300">Ignite Wrapped {year}
        <p className="text-xs font-medium text-white/80">{label}</p>
      </div>
      <button type="button" aria-label="Cerrar resumen" title="Cerrar resumen" className={control} onClick={() => setIndex(-1)}>
        <X size={18} />
      </button>
    </div>
    <div className="mt-3 flex gap-1" aria-hidden>{slides.map(([name], i) =>
      <span key={name} className={"h-1 flex-1 rounded " + (i <= index ? "bg-emerald-400" : "bg-white/25")} />)}</div>
    <div aria-live="polite" aria-atomic="true" className="flex min-h-56 items-center py-5">
      <div key={index} className="view-enter grid w-full min-w-0 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="min-w-0">
          <p className="text-sm font-medium">{caption}</p>
          <h3 className="my-2 wrap-anywhere text-3xl font-black leading-tight tracking-tight sm:text-5xl">{headline}</h3>
          <p className="text-sm text-white/80">{note}</p>
        </div>
        {top?.image ? <figure className="flex min-w-0 items-center gap-3 sm:block sm:w-40 sm:-rotate-3">
          <CoverImage src={top.image} alt={top.name} sizes="160px" className="size-14 shrink-0 rounded-xl shadow-xl sm:size-40" />
          <figcaption className="truncate text-xs text-white/80 sm:mt-2">#1 · {top.name}</figcaption>
        </figure> : <AudioLines className="size-12 text-emerald-400 sm:size-20" />}
      </div>
    </div>
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="Anterior" className={control} disabled={!index} onClick={() => setIndex(index - 1)}>
        <ArrowLeft size={18} />
      </button>
      <span className="text-sm font-semibold tabular-nums">{index + 1} / {slides.length}</span>
      <Button variant="solid" size="md" className="ui-target" aria-label={last ? "Finalizar" : "Siguiente"}
        onPress={() => setIndex(last ? -1 : index + 1)}>
        <span className="hidden sm:inline">{last ? "Finalizar" : "Siguiente"}</span>
        {last ? <Check size={18} /> : <ArrowRight size={18} />}
      </Button>
    </div>
  </section>;
}
