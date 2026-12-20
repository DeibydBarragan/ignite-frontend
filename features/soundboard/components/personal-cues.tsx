"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { LogIn, LogOut, Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassSelect } from "@/components/ui/glass-select";
import { GlassModal } from "@/components/ui/glass-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { httpRequest } from "@/lib/http";
import type { SoundItem } from "@/types/domain";

const schema = z.object({
  canManage: z.boolean(),
  policy: z.object({ enabled: z.boolean(), seconds: z.number(), cooldown: z.number() }),
  personal: z.object({ enter: z.string().nullable(), exit: z.string().nullable(), volume: z.number() }),
});
type Settings = z.infer<typeof schema>;
type Action = "enter" | "exit";

export function PersonalCues({ guildId, sounds, onClose }: {
  guildId?: string | null; sounds: SoundItem[]; onClose: () => void;
}) {
  const url = "/api/sound/guilds/" + guildId + "/cues";
  const [data, setData] = useState<Settings | null>(null);
  const [activePolicy, setActivePolicy] = useState<Settings["policy"] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [playing, setPlaying] = useState<Action | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!guildId) return;
    const request = new AbortController();
    void httpRequest(url, schema, { signal: request.signal }).then(result => {
      if (request.signal.aborted) return;
      if (result.ok) { setActivePolicy(result.data.policy); setData(result.data); setError(""); }
      else setError(result.status === 404 ? "Actualiza Ignite Sound para configurar estos sonidos." : result.error);
    });
    return () => { request.abort(); audio.current?.pause(); };
  }, [guildId, url, attempt]);

  function stop() {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }
  function preview(action: Action, id: string) {
    stop();
    if (playing === action || !data) return;
    const player = new Audio("/api/sound/sounds/" + encodeURIComponent(id) + "/preview");
    audio.current = player;
    player.volume = data.personal.volume / 100;
    const finish = () => { if (audio.current === player) stop(); };
    player.onended = finish;
    player.ontimeupdate = () => { if (player.currentTime >= data.policy.seconds) finish(); };
    setPlaying(action);
    void player.play().catch(() => {
      if (audio.current !== player) return;
      stop();
      toast("No se pudo escuchar el sonido.", "error");
    });
  }
  async function save(field: "policy" | "personal") {
    if (!data || pending) return;
    stop();
    setPending(true);
    const result = await httpRequest(url, schema, { method: "PUT", body: JSON.stringify({ [field]: data[field] }) });
    setPending(false);
    if (!result.ok) return setError(result.error);
    setError("");
    setActivePolicy(result.data.policy);
    setData({ ...data, [field]: result.data[field], canManage: result.data.canManage });
    toast(field === "policy" ? "Reglas del servidor actualizadas." : "Sonidos personales guardados.", "success");
  }
  const choices = [{ value: "", label: "Sin sonido" }, ...sounds.filter(item => item.hasFile)
    .map(item => ({ value: item.id, label: [item.emoji, item.name].filter(Boolean).join(" ") }))];
  return <GlassModal isOpen onClose={onClose} title="Entrada y salida" icon={<Volume2 size={18} />}
    subtitle="Elige qué se escuchará cuando entres o salgas del canal de voz.">
    <div className="space-y-4">
      {!guildId ? <p>Selecciona un servidor para configurar tus sonidos.</p> : !data && !error ?
        <Skeleton className="h-44 rounded-xl" /> : null}
      {error && <div role="alert" className="text-sm text-danger">{error}
        {!data && <button className="ml-2 underline" onClick={() => { setError(""); retry(n => n + 1); }}>Reintentar</button>}
      </div>}
      {data && activePolicy && <>
        <p className="text-xs text-fg-2 rounded-xl bg-raised p-3">
          {activePolicy.enabled ? "Activo en este servidor." : "El servidor tiene los sonidos desactivados."}
          {" "}El bot debe estar libre en el canal, con oyentes y sin otro bot de audio activo.
          {" "}Máximo {activePolicy.seconds} s por sonido y {activePolicy.cooldown} s entre tus activaciones.
        </p>
        <fieldset disabled={pending} className="space-y-3">
          {(["enter", "exit"] as const).map(action => {
            const title = action === "enter" ? "Al entrar" : "Al salir";
            const selected = data.personal[action];
            const available = choices.some(choice => choice.value === selected);
            return <div key={action} className="flex items-center gap-2">
              <div className="w-24 flex items-center gap-2 text-xs text-fg-2">
                {action === "enter" ? <LogIn size={16} /> : <LogOut size={16} />}{title}
              </div>
              <div className="flex-1 min-w-0">
                <GlassSelect title={title} options={choices} value={selected ?? ""} disabled={pending}
                  placeholder={selected && !available ? "Sonido eliminado" : "Sin sonido"}
                  onChange={value => { stop(); setData({ ...data, personal: { ...data.personal, [action]: value || null } }); }} />
              </div>
              <Button size="icon" isDisabled={!available || !selected} aria-label={`Escuchar · ${title}`}
                onPress={() => selected && preview(action, selected)}>
                {playing === action ? <Square size={14} /> : <Play size={14} />}
              </Button>
            </div>;
          })}
          {choices.length === 1 && <p className="text-xs text-fg-2">Añade un sonido con archivo de audio para seleccionarlo.</p>}
          <label className="flex gap-3 items-center text-xs text-fg-2">Volumen
            <input type="range" min="1" max="100" className="flex-1 accent-accent" value={data.personal.volume}
              onChange={event => {
                const volume = Number(event.target.value);
                if (audio.current) audio.current.volume = volume / 100;
                setData({ ...data, personal: { ...data.personal, volume } });
              }} /><span className="tabular-nums">{data.personal.volume}%</span>
          </label>
          <Button variant="solid" className="w-full" onPress={() => void save("personal")}>Guardar mis sonidos</Button>
        </fieldset>
        {data.canManage && <details className="border-t border-line pt-3 text-sm">
          <summary className="cursor-pointer font-medium">Reglas del servidor</summary>
          <fieldset disabled={pending} className="space-y-3 pt-4">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-accent"
              checked={data.policy.enabled} onChange={e => setData({ ...data, policy: { ...data.policy, enabled: e.target.checked } })} />
              Permitir sonidos personales</label>
            {(["seconds", "cooldown"] as const).map(key => <label key={key} className="flex gap-2 items-center text-xs text-fg-2">
              {key === "seconds" ? "Duración máxima" : "Tiempo de espera"}
              <input type="range" className="min-w-0 flex-1 accent-accent" value={data.policy[key]} min={key === "seconds" ? 1 : 15}
                max={key === "seconds" ? 10 : 600} step={key === "seconds" ? 1 : 5}
                onChange={e => setData({ ...data, policy: { ...data.policy, [key]: Number(e.target.value) } })} />
              {data.policy[key]} s</label>)}
            <Button onPress={() => void save("policy")}>Guardar reglas</Button>
          </fieldset>
        </details>}
      </>}
    </div>
  </GlassModal>;
}
