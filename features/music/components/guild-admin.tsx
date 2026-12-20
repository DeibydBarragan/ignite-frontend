"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw, SlidersHorizontal } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useGuildStore } from "@/features/guild/guild-store";
import { syncPlayerState } from "@/hooks/use-player-sync";
import { musicUrl } from "@/lib/ignite-api";
import { httpRequest } from "@/lib/http";
import { adminSchema, settingsSchema, type Administration, type Settings } from "@/lib/social";
import { setActiveTab } from "@/lib/tab-store";
import { useSocial } from "../stores/social-store";
import { useQueueStore } from "../stores/queue-store";

const labels: Record<string,string> = {
  enable:"Activó la votación", disable:"Desactivó la votación", settings:"Cambió los permisos o las reglas",
  vote:"Votó para saltar", skip:"Saltó una canción", balance:"Equilibró la cola", unbalance:"Deshizo el equilibrio de la cola",
  play:"Inició la reproducción", replace:"Reemplazó la canción", enqueue:"Añadió música a la cola",
  stop:"Detuvo la reproducción", volume:"Cambió el volumen", pause:"Pausó la reproducción", resume:"Reanudó la reproducción",
  toggle:"Alternó la pausa", previous:"Volvió a la canción anterior", jump:"Saltó a otra posición",
  move:"Movió una canción", remove:"Quitó una canción", undo:"Restauró la cola", clear:"Vació la cola",
  filter:"Cambió el filtro", shuffle:"Mezcló la cola", seek:"Cambió la posición", loop:"Cambió la repetición",
  autoplay:"Cambió la reproducción automática", deafen:"Ensordeció al bot", undeafen:"Reactivó la escucha",
};

function Activity({events}: Pick<Administration,"events">) {
  if (!events.length) return <p className="py-8 text-center text-sm text-fg-2">Todavía no hay actividad registrada.</p>;
  return <ol className="divide-y divide-line text-sm">
    {events.map((e,i) => <li key={e.at + "-" + i} className="grid grid-cols-[5.5rem_1fr] items-start gap-2 py-3">
      <time className="text-xs tabular-nums text-fg-2" dateTime={new Date(e.at).toISOString()}>
        {new Date(e.at).toLocaleString("es", {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
      </time>
      <div className="min-w-0">
        <p className="truncate font-semibold text-fg">{e.name ?? "Usuario · " + e.userId.slice(-6)}</p>
        <p className="text-fg-2">{labels[e.action] ?? "Actualizó la reproducción"}{e.value !== undefined && " al " + e.value + " %"}</p>
      </div>
    </li>)}
  </ol>;
}

function Rules({draft, change}: {draft: Settings; change: (s: Settings) => void}) {
  const social = useSocial();
  const toggle = (key: "enabled" | "adminSkip" | "requesterSkip" | "adminBalance", label: string) =>
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
      {label}
      <span className="relative grid h-6 w-10 shrink-0 place-items-center">
        <input type="checkbox" role="switch" className="peer absolute inset-0 cursor-pointer appearance-none rounded-full border border-line bg-raised checked:bg-accent focus-visible:outline-2 focus-visible:outline-accent"
          checked={draft[key]} onChange={e => change({...draft, [key]:e.target.checked})} />
        <span aria-hidden="true" className="pointer-events-none absolute left-1 size-4 rounded-full bg-fg-2 shadow-sm peer-checked:translate-x-4 peer-checked:bg-accent-ink motion-safe:transition-transform" />
      </span>
    </label>;
  const number = (key: "percent" | "minimum", label: string) =>
    <label className="flex items-center justify-between gap-2 text-fg-2">
      {label}<input className="glass-input h-9 w-20 px-2 text-fg tabular-nums" type="number" min={1} max={100}
        value={draft[key] || ""} onChange={e => change({...draft,[key]: Number(e.target.value)})} />
    </label>;
  return <div className="divide-y divide-line text-sm">
    <section className="pb-4">
      <h3 className="font-semibold">Reproducción</h3>
      {toggle("enabled","Votación para saltar")}
      <p className="text-xs leading-relaxed text-fg-2">Un voto por persona en el canal del bot. Cada canción inicia una nueva votación.</p>
      {draft.enabled && <div className="mt-4 space-y-3">
        {number("percent","Porcentaje necesario (%)")}
        {number("minimum","Mínimo de votos")}
        <p className="text-xs text-fg-2">Se aplica el mayor de los dos requisitos. Si faltan oyentes, solo podrán saltar las personas exentas.</p>
        {!!social?.listeners && settingsSchema.safeParse(draft).success &&
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs font-medium text-accent">
            Para {social.listeners} en el canal se necesitan {Math.max(draft.minimum, Math.ceil(social.listeners * draft.percent / 100))} votos.
          </p>}
      </div>}
    </section>
    <section className="py-4">
      <h3 className="mb-1 font-semibold">Permisos</h3>
      {draft.enabled && <>
        {toggle("adminSkip","Permitir que los administradores salten directamente")}
        {toggle("requesterSkip","Permitir que quien pidió la canción la salte")}
      </>}
      {toggle("adminBalance","Reservar el equilibrio de la cola a administradores")}
      <p className="text-xs text-fg-2">Equilibrar alterna solicitantes una vez. Requiere estar en el canal de voz y puede deshacerse durante dos minutos.</p>
    </section>
  </div>;
}

export function GuildAdmin({guildId, close}: {guildId: string; close: () => void}) {
  const {toast} = useToast();
  const [activity, show] = useState(false);
  const [data, set] = useState<Administration>();
  const [draft, change] = useState<Settings>();
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [busy, pending] = useState(false);
  const social = useSocial();
  const count = useQueueStore(s => s.queue.length);
  const path = musicUrl("guilds/" + encodeURIComponent(guildId) + "/admin");

  useEffect(() => {
    const c = new AbortController();
    void httpRequest(path, adminSchema, {signal:c.signal,cache:"no-store"}).then(res => {
      if (c.signal.aborted) return;
      if (!res.ok) return fail(res.status === 403 ? "Necesitas ser administrador de este servidor en Discord." :
        "No se pudo consultar el servidor. Comprueba que el bot esté conectado y actualizado.");
      set(res.data);
      change(res.data.settings);
    });
    return () => c.abort();
  }, [path,attempt]);

  async function save() {
    if (busy || !settingsSchema.safeParse(draft).success) return;
    pending(true);
    try {
      const res = await httpRequest(path, adminSchema, {method:"PUT",body:JSON.stringify(draft)});
      if (useGuildStore.getState().selectedGuildId !== guildId) return;
      if (!res.ok) {
        if (res.status === 403) fail("Ya no tienes permisos para administrar este servidor.");
        return toast("No se pudieron guardar los cambios.", "error");
      }
      set(res.data);
      change(res.data.settings);
      toast("Reglas del servidor guardadas.", "success");
      await syncPlayerState(guildId);
    } finally { pending(false); }
  }

  const dirty = data && JSON.stringify(data.settings) !== JSON.stringify(draft);
  const valid = settingsSchema.safeParse(draft).success;
  const refresh = () => { set(undefined); fail(""); retry(n => n + 1); };
  return <GlassModal isOpen onClose={close} isDismissable={!busy} title="Administración del servidor" maxWidth="xl"
    icon={<SlidersHorizontal size={17} />} subtitle={data?.name}
    footer={<div className="flex flex-wrap items-center justify-end gap-2">
      {data && !error && <Button isDisabled={busy || dirty} onPress={refresh}><RefreshCw size={14}/> Actualizar</Button>}
      <Button isDisabled={busy} onPress={close}>Cerrar</Button>
      {data && !error && <Button variant="solid" isLoading={busy} isDisabled={!dirty || busy || !valid} onPress={save}>Guardar cambios</Button>}
    </div>}>
    {error ? <div className="space-y-4 text-sm"><p role="alert">{error}</p><Button onPress={refresh}>Reintentar</Button></div>
    : !data || !draft ? <div role="status" aria-label="Comprobando permisos" className="space-y-4">
      <Skeleton className="h-8 w-2/3"/><Skeleton className="h-28 w-full"/><Skeleton className="h-16 w-full"/>
    </div> : <>
      <div className="mb-5 flex items-center gap-1 rounded-xl bg-raised p-1 text-xs">
        {["General","Registro de actividad"].map((name,i) => <button type="button" key={name} aria-pressed={activity === !!i}
          className="flex-1 rounded-lg px-2 py-2 font-medium text-fg-2 aria-pressed:bg-accent aria-pressed:text-accent-ink"
          onClick={() => show(!!i)}>{name}</button>)}
      </div>
      {activity ? <><p className="text-xs text-fg-2">Últimas 100 acciones de este servidor</p><Activity events={data.events}/></> :
        <fieldset disabled={busy}>
          <dl className="mb-5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line py-3 text-center">
            {([["En cola", count], ["Oyentes", social?.listeners ?? 0], ["Acciones", data.events.length]] as const).map(([label, n]) =>
              <div key={label} className="flex flex-col-reverse gap-1">
                <dt className="text-xs text-fg-2">{label}</dt><dd className="text-lg font-semibold tabular-nums">{n}</dd>
              </div>)}
          </dl>
          <Rules draft={draft} change={change}/>
          {!valid && <p role="alert" className="mb-3 text-xs text-warning">Usa números enteros de 1 a 100.</p>}
          <div className="flex flex-wrap gap-2">
            {(["soundboard","voice"] as const).map(tab => <Button key={tab} onPress={() => {close();setActiveTab(tab);}}>
              {tab === "voice" ? "Comandos de voz" : "Soundboard"} <ArrowUpRight size={14}/>
            </Button>)}
          </div>
        </fieldset>}
    </>}
  </GlassModal>;
}
