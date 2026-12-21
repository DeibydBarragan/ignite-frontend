"use client";

import type { ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeField, clock } from "./clip-time-field";

type Props = {
  start: number;
  end: number;
  duration: number;
  zoom: number;
  onZoom: (seconds: number) => void;
  onStart: (time: number) => void;
  onEnd: (time: number) => void;
  playing: boolean;
  toggle: () => void;
  pending?: boolean;
  locked?: boolean;
  rate?: number;
  status?: "loading" | "ready" | "empty" | "error";
  retry?: () => void;
  children: ReactNode;
};

export function ClipSelection({
  start, end, duration, zoom, onZoom, onStart, onEnd, playing, toggle, pending, locked = false,
  rate = 1, status = "ready", retry, children,
}: Props) {
  const seconds = Number((end - start).toFixed(1));
  return <section aria-label="Selección del clip" className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="text-sm font-semibold">Selecciona el fragmento</h4>
      <Button className="ui-target" onPress={toggle} isLoading={pending} isDisabled={locked}
        aria-label={pending ? "Preparando vista previa" : playing ? "Detener vista previa" : "Reproducir fragmento"}>
        {playing ? <Pause size={15} /> : <Play size={15} />}
        {playing ? "Detener" : "Escuchar"}
      </Button>
    </div>
    <div className="space-y-2 rounded-xl border border-line bg-raised/50 p-3">
      {duration > 15 && <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-medium text-fg-2">Zoom</span>
        <div role="group" aria-label="Ampliación de la onda" className="flex gap-1 rounded-xl bg-raised p-1">
          {[15, 30, 60].filter(n => n !== 60 || duration > 30).map(n =>
            <button key={n} type="button" disabled={locked || seconds > n} aria-label={`Mostrar ${n} segundos`}
              aria-pressed={zoom === n} onClick={() => { if (n !== zoom) onZoom(n); }}
              className="ui-target min-w-11 cursor-pointer rounded-lg px-2 py-2 text-xs font-medium tabular-nums text-fg-2 aria-pressed:bg-card aria-pressed:text-accent aria-pressed:shadow-sm disabled:opacity-40">
              {n} s
            </button>)}
        </div>
      </div>}
      {status === "loading" ? <div role="status" aria-label="Cargando forma de onda">
        <Skeleton className="h-24 w-full rounded-lg" />
      </div> : <>
        {(status === "error" || status === "empty") && <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
          {status === "empty" ? "No hay audio disponible en este tramo." : "No se pudo cargar la onda."}
          {retry && <Button onPress={retry}>Reintentar</Button>}
        </div>}
        {children}
      </>}
      <p className="text-xs leading-relaxed text-fg-2">Arrastra los extremos o escribe los tiempos.</p>
      <div className="grid grid-cols-3 items-end gap-2">
        <TimeField label="Inicio" value={start} disabled={locked} onCommit={onStart} />
        <TimeField label="Fin" value={end} disabled={locked} onCommit={onEnd} />
        <div className="space-y-1.5 text-center text-xs text-fg-2">
          <span className="block">Duración</span>
          <output aria-label="Duración del clip" className="ui-target grid h-10 place-items-center rounded-lg bg-accent-soft font-semibold tabular-nums text-accent">
            {clock(seconds)}
          </output>
        </div>
      </div>
      {rate !== 1 && <p className="text-xs text-fg-2">Con el efecto se escucharán {clock(Math.min(30, seconds / rate))}.</p>}
    </div>
  </section>;
}
