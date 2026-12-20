"use client";

import { useState } from "react";
import { CoverImage } from "@/components/ui/cover-image";
import type { Scope, Statistics } from "@/lib/schemas/statistics";
import { Wrapped } from "./wrapped";

const panel = "min-w-0 rounded-2xl border border-line p-4";
const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const hour = (n: number) => String(n).padStart(2, "0") + ":00";
const number = (n: number) => n.toLocaleString("es", { maximumFractionDigits: 1 });

function Ranking({ title, rows }: { title: string; rows: Statistics["tracks"] }) {
  return <section className={panel}>
    <h3 className="font-semibold">{title}</h3>
    {!rows.length && <p className="mt-3 text-sm text-fg-2">Sin datos suficientes</p>}
    <ol className="mt-3 space-y-3">
      {rows.map(({ name, image, plays }, i) => <li key={i} className="flex items-center gap-3 text-sm">
        <span className="text-xs tabular-nums text-fg-2">{i + 1}</span>
        {image && <CoverImage src={image} alt={name} className="size-9 shrink-0 rounded-lg" sizes="36px" />}
        <div className="min-w-0 flex-1">
          <p className="truncate" title={name}>{name}</p>
          <div className="mt-1.5 h-1 rounded bg-raised">
            <div className="h-full rounded bg-accent" style={{width: 100 * plays / rows[0].plays + "%"}} />
          </div>
        </div>
        <span className="tabular-nums">{number(plays)}</span>
      </li>)}
    </ol>
  </section>;
}

function Activity({ data, tz }: { data: Statistics; tz: string }) {
  const [detail, setDetail] = useState("");
  const max = Math.max(...data.heat.flat(), 1);
  const grid = "grid grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-px sm:gap-1";
  return <section className={panel + " space-y-2"}>
    <h3 className="font-semibold">Actividad por hora</h3>
    <p className="pb-2 text-xs text-fg-2">Hora punta · {hour(data.peak ?? 0)} · {data.hours[data.peak ?? 0]} reproducciones · {tz}</p>
    <div className={grid + " text-[10px] text-fg-2"}>
      <span />{[0,4,8,12,16,20].map(h => <span key={h} className="col-span-4">{hour(h)}</span>)}
    </div>
    {data.heat.map((row, d) => <div key={d} className={grid}>
      <span className="text-xs text-fg-2">{days[d]}</span>
      {row.map((value, h) => {
        const label = days[d] + " · " + hour(h) + " · " + value + " reproducciones";
        return <button type="button" key={h} aria-label={label} title={label} disabled={!value}
          className={"h-5 rounded-sm " + (value ? "cursor-pointer bg-accent" : "bg-raised")}
          style={{opacity: value ? 0.25 + 0.75 * value / max : 1}}
          onFocus={() => setDetail(label)} onClick={() => setDetail(label)} onMouseEnter={() => setDetail(label)} />;
      })}
    </div>)}
    <p className="text-xs text-fg-2" aria-live="polite">{detail || "Más intensidad indica más reproducciones. Toca una hora para ver el detalle."}</p>
  </section>;
}

interface Props { data: Statistics; scope: Scope; label: string; period: string; tz: string }

export function Report({ data, scope, label, period, tz }: Props) {
  const { totals, previous, records, timeline } = data;
  const max = Math.max(...timeline.map(item => item.plays), 1);
  const delta = previous && totals.plays - previous.plays;
  const stats = [
    ["Reproducciones", number(totals.plays)],
    [scope === "presence" ? "Minutos en el canal" : "Minutos emitidos", totals.measured ? number(totals.ms / 60000) : "—"],
    ["Temas distintos", number(totals.tracks)], ["Artistas o canales", number(totals.artists)],
  ];
  return <div className="space-y-4 text-fg">
    {data.truncated && <p className="text-sm text-fg-2">{data.source === "local" ?
      "Historial parcial del bot local, hasta 500 reproducciones." : "Historial parcial. Se muestran las últimas 10.000 entradas disponibles."}</p>}
    {scope !== "presence" && <p className="text-sm text-fg-2">{scope === "requests" ?
      "Canciones que pediste y se reprodujeron. El tiempo corresponde al audio emitido por el bot." :
      "Incluye reproducción automática. El ranking de personas cuenta solo solicitudes con usuario."}</p>}
    {!totals.plays ? <p role="status" className="py-6 text-center text-sm text-fg-2">Sin reproducciones registradas en este periodo.</p> :
      <>
        {period.length === 4 && <Wrapped data={data} year={period} label={label} />}
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map(([name, value]) => <div key={name} className="rounded-xl bg-raised p-3">
            <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-fg-2">{name}</p>
          </div>)}
        </section>
        <div className="space-y-1 text-xs text-fg-2">
          {previous && <p>{previous.plays ? (delta && delta > 0 ? "+" : "") + delta + " reproducciones frente a " +
            previous.period + " (" + number(previous.plays) + ")" : "No hay registros para comparar con " + previous.period}.</p>}
          {totals.measured < totals.plays && <p>Tiempo medido en {totals.measured} de {totals.plays} reproducciones.</p>}
          {totals.legacy > 0 && <p>{totals.legacy} registros antiguos sin distinción entre solicitud y reproducción automática.</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Ranking title="Canciones más reproducidas" rows={data.tracks} />
          <Ranking title="Artistas y canales" rows={data.artists} />
          {scope === "guild" && <Ranking title="Más solicitudes" rows={data.users} />}
          <Ranking title="Géneros sugeridos" rows={data.genres} />
          <section className={panel}>
            <h3 className="font-semibold">Récords {period === "all" ? "históricos" : "del periodo"}</h3>
            <p className="mt-3 text-sm">Racha · {records.streak} días consecutivos</p>
            {records.busiest && <p className="mt-2 text-sm">Día más activo · {records.busiest.date} · {records.busiest.plays} reproducciones</p>}
          </section>
        </div>
        <p className="text-xs text-fg-2">Géneros estimados por palabras del título. {data.classified} de {totals.plays} con coincidencia.</p>
        <Activity data={data} tz={tz} />
        <section className={panel}>
          <h3 className="font-semibold">Evolución musical</h3>
          <p className="mb-3 text-xs text-fg-2">Periodos con actividad · artista principal y reproducciones totales</p>
          <ol className="max-h-64 space-y-2 overflow-y-auto text-xs">
            {timeline.map(item => <li key={item.date} className="flex items-center gap-3 tabular-nums">
              <time>{item.date}</time>
              <div className="relative min-w-0 flex-1 overflow-hidden rounded-md bg-raised">
                <div className="absolute inset-y-0 bg-accent/20" style={{ width: 100 * item.plays / max + "%" }} />
                <p className="relative truncate px-2 py-1.5">{item.artist || "—"}</p>
              </div>
              {number(item.plays)}
            </li>)}
          </ol>
        </section>
      </>}
  </div>;
}
