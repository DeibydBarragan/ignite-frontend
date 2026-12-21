"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw, SlidersHorizontal, History, Settings2 } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingControl, SaveNotice } from "@/components/ui/setting-controls";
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
  const toggle = (key: "enabled" | "adminSkip" | "requesterSkip" | "adminBalance", label: string, description: string) =>
    <SettingControl label={label} description={description} checked={draft[key]}
      onChange={value => change({ ...draft, [key]: value })} />;
  const number = (key: "percent" | "minimum", label: string) => {
    const invalid = !Number.isInteger(draft[key]) || draft[key] < 1 || draft[key] > 100;
    return <label className="flex min-w-0 items-center justify-between gap-2 text-sm sm:flex-col sm:items-start">
      {label}
      <input className="ui-target glass-input h-10 w-20 px-3 text-fg tabular-nums sm:w-full" type="number"
        min={1} max={100} step={1} aria-invalid={invalid} aria-describedby="vote-requirements"
        value={draft[key] || ""} onChange={e => change({...draft,[key]: Number(e.target.value)})} />
    </label>;
  };
  const required = social && Math.max(draft.minimum, Math.ceil(social.listeners * draft.percent / 100));
  return <div className="divide-y divide-line text-sm">
    <section className="pb-4">
      <h4 className="font-semibold">Reproducción</h4>
      {toggle("enabled","Votación para saltar","Cada oyente del canal puede votar una vez por canción.")}
      {draft.enabled && <div className="mt-2 space-y-3 rounded-xl bg-raised p-3">
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
          {number("percent","Porcentaje necesario (%)")}
          {number("minimum","Mínimo de votos")}
        </div>
        <p id="vote-requirements" className="text-xs leading-relaxed text-fg-2">
          Se usa el mayor de los dos requisitos. Si faltan oyentes, solo podrán saltar las personas exentas.
        </p>
        {!settingsSchema.safeParse(draft).success
          ? <p role="alert" className="text-xs text-danger">Usa números enteros de 1 a 100.</p>
          : social && social.listeners > 0 && <p role="status" className="text-xs font-semibold tabular-nums text-accent">
              {social.listeners} {social.listeners === 1 ? "oyente" : "oyentes"} · {required} {required === 1 ? "voto necesario" : "votos necesarios"}
            </p>}
      </div>}
    </section>
    <section className="py-4">
      <h4 className="mb-1 font-semibold">Permisos</h4>
      {draft.enabled && <>
        {toggle("adminSkip","Permitir que los administradores salten directamente","Pueden cambiar de canción sin reunir votos.")}
        {toggle("requesterSkip","Permitir que quien pidió la canción la salte","Solo se aplica al tema que pidió esa persona.")}
      </>}
      {toggle("adminBalance","Reservar el equilibrio de la cola a administradores",
        "Equilibrar alterna los turnos de quienes pidieron música. Requiere estar en el canal de voz y se puede deshacer durante dos minutos.")}
    </section>
  </div>;
}

export function GuildAdmin({guildId, close}: {guildId: string; close: () => void}) {
  const [notice, notify] = useState<"success" | "error">();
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
    if (busy || activity || !settingsSchema.safeParse(draft).success) return;
    notify(undefined);
    pending(true);
    try {
      const res = await httpRequest(path, adminSchema, {method:"PUT",body:JSON.stringify(draft)});
      if (useGuildStore.getState().selectedGuildId !== guildId) return;
      if (!res.ok) {
        if (res.status === 403) fail("Ya no tienes permisos para administrar este servidor.");
        return notify("error");
      }
      set(res.data);
      change(res.data.settings);
      notify("success");
      await syncPlayerState(guildId);
    } finally { pending(false); }
  }

  const dirty = data && JSON.stringify(data.settings) !== JSON.stringify(draft);
  const valid = settingsSchema.safeParse(draft).success;
  function edit(next: Settings) {
    notify(undefined);
    if (!next.enabled && data) {
      // No dejar un valor inválido en un campo que acaba de ocultarse.
      for (const key of ["percent","minimum"] as const) {
        if (!settingsSchema.shape[key].safeParse(next[key]).success) next[key] = data.settings[key];
      }
    }
    change(next);
  }
  const refresh = () => { notify(undefined); set(undefined); fail(""); retry(n => n + 1); };
  return <GlassModal isOpen onClose={close} isDismissable={!busy} title="Administración del servidor" maxWidth="xl"
    icon={<SlidersHorizontal size={17} />} subtitle={error ? undefined : data?.name}
    footer={<div className="flex w-full flex-wrap items-center justify-end gap-2">
      {notice && !activity && !error && <div className="w-full">
        <SaveNotice error={notice === "error"} message={notice === "success" ? "Reglas del servidor guardadas." : "No se pudieron guardar los cambios."} />
      </div>}
      {activity && dirty && !error && <p role="status" className="w-full text-xs text-fg-2">Tienes cambios sin guardar en Ajustes.</p>}
      {data && !error && <Button aria-label="Actualizar" title="Actualizar" isDisabled={busy || dirty} onPress={refresh}><RefreshCw size={14}/><span className="hidden sm:inline">Actualizar</span></Button>}
      <Button isDisabled={busy} onPress={close}>Cerrar</Button>
      {data && !activity && !error && <Button variant="solid" isLoading={busy} isDisabled={!dirty || busy || !valid} onPress={save}>Guardar cambios</Button>}
    </div>}>
    {error ? <div className="space-y-4 text-sm"><p role="alert">{error}</p><Button onPress={refresh}>Reintentar</Button></div>
    : !data || !draft ? <div role="status" aria-label="Comprobando permisos" className="space-y-4">
      <Skeleton className="h-8 w-2/3"/><Skeleton className="h-28 w-full"/><Skeleton className="h-16 w-full"/>
    </div> : <>
      <div role="group" aria-label="Secciones de administración" className="mb-4 flex gap-1 rounded-xl bg-raised p-1">
        {(["Ajustes","Registro de actividad"] as const).map((name,i) => <button type="button" key={name}
          aria-pressed={activity === !!i} disabled={busy} onClick={() => show(!!i)}
          className="ui-target flex flex-auto items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-xs font-medium text-fg-2 hover:text-fg aria-pressed:bg-card aria-pressed:text-accent aria-pressed:shadow-sm sm:px-3">
          {i ? <History size={15}/> : <Settings2 size={15}/>}{name}
        </button>)}
      </div>
      {activity ? <><p className="text-xs text-fg-2">Últimas 100 acciones de este servidor</p><Activity events={data.events}/></> :
        <fieldset className="min-w-0" disabled={busy}>
          <dl className="mb-5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line py-3 text-center">
            {([["En cola", count], ["Oyentes", social?.listeners ?? 0], ["Acciones", data.events.length]] as const).map(([label, n]) =>
              <div key={label} className="flex flex-col-reverse gap-1">
                <dt className="text-xs text-fg-2">{label}</dt><dd className="text-lg font-semibold tabular-nums">{n}</dd>
              </div>)}
          </dl>
          <p className="mb-4 text-xs leading-relaxed text-fg-2">Estas reglas se aplican a todo el servidor. Los cambios de «Apariencia e instalación» solo afectan a tu cuenta.</p>
          <Rules draft={draft} change={edit} />
          <h4 className="mb-2 border-t border-line pt-4 font-semibold">Otras secciones</h4>
          <div className="flex flex-wrap gap-2">
            {(["soundboard","voice"] as const).map(tab => <Button key={tab} onPress={() => {close();setActiveTab(tab);}}>
              {tab === "voice" ? "Comandos de voz" : "Soundboard"} <ArrowUpRight size={14}/>
            </Button>)}
          </div>
        </fieldset>}
    </>}
  </GlassModal>;
}
