"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Statistics } from "@/lib/schemas/statistics";

const days = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const hour = (n: number) => String(n).padStart(2, "0") + ":00";
const count = (n: number) => n === 1 ? "1 reproducción" : n.toLocaleString("es") + " reproducciones";
const row = "grid grid-cols-[2rem_repeat(6,minmax(0,1fr))] gap-1 lg:grid-cols-[2rem_repeat(24,minmax(0,1fr))]";
const cell = (h: number, block: number) => Math.floor(h / 6) === block ? "block" : "hidden lg:block";

function HourList({ heat }: Pick<Statistics, "heat">) {
  return <dl aria-label="Reproducciones por día y hora" className="divide-y divide-line text-sm">
    {heat.map((values, day) => {
      const active = values.flatMap((plays, h) => plays ? [hour(h) + " · " + count(plays)] : []);
      return <div key={day} className="grid gap-1 py-2 sm:grid-cols-[7rem_1fr]">
        <dt className="font-medium">{days[day]}</dt>
        <dd className="text-fg-2">{active.length ?
          <ul className="grid gap-x-3 gap-y-1 tabular-nums md:grid-cols-2">
            {active.map(line => <li key={line}>{line}</li>)}
          </ul> : "Sin reproducciones"}</dd>
      </div>;
    })}
  </dl>;
}

export function Activity({ data, tz }: { data: Statistics; tz: string }) {
  const help = useId();
  const [list, showList] = useState(false);
  const [slot, select] = useState(() => {
    const h = data.peak ?? data.hours.indexOf(Math.max(...data.hours));
    const values = data.heat.map(hours => hours[h]);
    return 24 * values.indexOf(Math.max(...values)) + h;
  });
  const selected = useRef<HTMLButtonElement>(null);
  const navigating = useRef(false);
  const max = Math.max(...data.heat.flat(), 1);
  const day = Math.floor(slot / 24);
  const time = slot % 24;
  const block = Math.floor(time / 6);
  const description = (d: number, h: number) => days[d] + " · " + hour(h) + " · " + count(data.heat[d][h]);
  // Al cruzar de franja, la nueva hora debe ser visible antes de recibir el foco.
  useLayoutEffect(() => {
    if (navigating.current) selected.current?.focus();
    navigating.current = false;
  }, [slot]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const moves: Record<string, number> = {
      ArrowRight: time < 23 ? 1 : 0, ArrowLeft: time > 0 ? -1 : 0,
      ArrowUp: day > 0 ? -24 : 0, ArrowDown: day < 6 ? 24 : 0,
      Home: -time, End: 23 - time,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    const delta = moves[event.key];
    if (delta) {
      navigating.current = true;
      select(slot + delta);
    }
  }

  return <section aria-label="Actividad por hora" className="min-w-0 space-y-3 rounded-xl border border-line p-3 sm:p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">Actividad por hora</h3>
      <div role="group" aria-label="Vista de actividad" className="flex rounded-xl border border-line bg-raised p-1">
        {["Mapa","Lista"].map((label, i) => <button key={label} type="button" aria-pressed={list === !!i}
          onClick={() => showList(!!i)}
          className="ui-target cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-fg-2 aria-pressed:bg-card aria-pressed:text-accent aria-pressed:shadow-sm">
          {label}
        </button>)}
      </div>
    </div>
    <p className="text-xs leading-relaxed text-fg-2">
      {data.peak !== null && <>Hora punta · {hour(data.peak)} · {count(data.hours[data.peak])} · </>}{tz}
    </p>
    {list ? <HourList heat={data.heat} /> : <>
      <div className="flex items-center justify-between lg:hidden">
        <Button isIconOnly aria-label="Seis horas anteriores" isDisabled={!block} onPress={() => select(slot - 6)}>
          <ChevronLeft size={16} />
        </Button>
        <span className="text-sm font-medium tabular-nums">{hour(block * 6)} – {hour(block * 6 + 5).slice(0,2)}:59</span>
        <Button isIconOnly aria-label="Seis horas siguientes" isDisabled={block === 3} onPress={() => select(slot + 6)}>
          <ChevronRight size={16} />
        </Button>
      </div>
      <div role="group" aria-label="Mapa de reproducciones" aria-describedby={help} className="space-y-1">
        <div aria-hidden className={row + " text-center text-xs tabular-nums text-fg-2"}>
          <span />{data.hours.map((_, h) => <span key={h} className={cell(h, block)}>{hour(h).slice(0,2)}</span>)}
        </div>
        {data.heat.map((values, d) => <div key={d} className={row}>
          <span aria-hidden className="self-center text-xs text-fg-2">{days[d].slice(0,3)}</span>
          {values.map((value, h) => {
            const index = d * 24 + h;
            const active = slot === index;
            return <button type="button" key={h} ref={active ? selected : null}
              aria-label={description(d,h)} title={description(d,h)} aria-pressed={active}
              tabIndex={active ? 0 : -1} onClick={() => select(index)} onKeyDown={navigate}
              className={cell(h, block) + " relative h-10 cursor-pointer rounded bg-line hover:ring-1 hover:ring-fg-2 aria-pressed:ring-2 aria-pressed:ring-fg lg:h-7"}>
              {value > 0 && <span className="absolute inset-0 rounded bg-accent" style={{opacity: 0.25 + 0.75 * value / max}} />}
            </button>;
          })}
        </div>)}
      </div>
      <p role="status" className="text-sm font-semibold tabular-nums">{description(day,time)}</p>
      <p id={help} className="text-xs leading-relaxed text-fg-2">
        Más intensidad indica más reproducciones. Toca una celda o usa las flechas para consultar otra hora.
      </p>
    </>}
  </section>;
}
