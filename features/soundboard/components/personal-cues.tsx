"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { LogIn, LogOut, Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassSelect } from "@/components/ui/glass-select";
import { GlassModal } from "@/components/ui/glass-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingControl, SaveNotice } from "@/components/ui/setting-controls";
import { AudioSlider } from "@/components/ui/audio-slider";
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
  const [saved, markSaved] = useState<"personal" | "policy">();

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
    if (playing === action || !data || !activePolicy) return;
    const player = new Audio("/api/sound/sounds/" + encodeURIComponent(id) + "/preview");
    audio.current = player;
    player.volume = data.personal.volume / 100;
    const finish = () => { if (audio.current === player) stop(); };
    player.onended = finish;
    player.ontimeupdate = () => { if (player.currentTime >= activePolicy.seconds) finish(); };
    setPlaying(action);
    void player.play().catch(() => {
      if (audio.current !== player) return;
      stop();
      setError("No se pudo escuchar el sonido.");
    });
  }
  async function save(field: "policy" | "personal") {
    if (!data || pending) return;
    stop();
    markSaved(undefined);
    setError("");
    setPending(true);
    const result = await httpRequest(url, schema, { method: "PUT", body: JSON.stringify({ [field]: data[field] }) });
    setPending(false);
    if (!result.ok) return setError(result.error);
    setError("");
    setActivePolicy(result.data.policy);
    setData({ ...data, [field]: result.data[field], canManage: result.data.canManage });
    markSaved(field);
  }
  const choices = [{ value: "", label: "Sin sonido" }, ...sounds.filter(item => item.hasFile)
    .map(item => ({ value: item.id, label: [item.emoji, item.name].filter(Boolean).join(" ") }))];
  return <GlassModal isOpen onClose={onClose} title="Entrada y salida" icon={<Volume2 size={18} />}
    isDismissable={!pending} subtitle="Elige qué sonará cuando entres o salgas del canal de voz.">
    <div className="space-y-4" onChangeCapture={() => markSaved(undefined)}>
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
        <fieldset disabled={pending} className="min-w-0 space-y-3">
          <legend className="mb-1 text-sm font-semibold">Mis sonidos</legend>
          <p className="text-xs text-fg-2">La vista previa solo se escucha en este dispositivo.</p>
          {(["enter", "exit"] as const).map(action => {
            const title = action === "enter" ? "Al entrar" : "Al salir";
            const selected = data.personal[action];
            const available = choices.some(choice => choice.value === selected);
            return <div key={action} className="flex items-center gap-2">
              <div className="w-20 shrink-0 flex items-center gap-2 text-xs text-fg-2">
                {action === "enter" ? <LogIn size={16} /> : <LogOut size={16} />}{title}
              </div>
              <div className="flex-1 min-w-0">
                <GlassSelect title={title} options={choices} value={selected ?? ""} disabled={pending}
                  placeholder={selected && !available ? "Sonido eliminado" : "Sin sonido"}
                  onChange={value => { markSaved(undefined); stop(); setData({ ...data, personal: { ...data.personal, [action]: value || null } }); }} />
              </div>
              <Button size="icon" className="shrink-0" aria-pressed={playing === action} title={playing === action ? "Detener" : "Probar en este dispositivo"} isDisabled={!available || !selected || pending} aria-label={`Escuchar · ${title}`}
                onPress={() => selected && preview(action, selected)}>
                {playing === action ? <Square size={14} /> : <Play size={14} />}
              </Button>
            </div>;
          })}
          {choices.length === 1 && <p className="text-xs text-fg-2">Añade un sonido con archivo de audio para seleccionarlo.</p>}
          <AudioSlider label="Volumen" unit="%" min={1} value={data.personal.volume}
              onChange={volume => {
                if (audio.current) audio.current.volume = volume / 100;
                setData({ ...data, personal: { ...data.personal, volume } });
              }} />
          <Button variant="solid" className="w-full" onPress={() => void save("personal")}>Guardar mis sonidos</Button>
          {saved === "personal" && <SaveNotice message="Sonidos personales guardados." />}
        </fieldset>
        {data.canManage && <details className="rounded-xl border border-line bg-raised px-3 py-1 text-sm">
          <summary className="ui-target cursor-pointer py-2.5 font-semibold">Reglas del servidor</summary>
          <fieldset disabled={pending} className="min-w-0 space-y-3 border-t border-line py-3">
            <SettingControl label="Permitir sonidos personales" description="Estas reglas se aplican a todos los miembros del servidor." checked={data.policy.enabled}
              onChange={enabled => setData({ ...data, policy: { ...data.policy, enabled } })} />
            {(["seconds", "cooldown"] as const).map(key => <AudioSlider key={key} unit="s" label={key === "seconds" ? "Duración máxima" : "Tiempo de espera"} value={data.policy[key]} min={key === "seconds" ? 1 : 15}
                max={key === "seconds" ? 10 : 600} step={key === "seconds" ? 1 : 5}
                onChange={value => setData({ ...data, policy: { ...data.policy, [key]: value } })} />)}
            <Button className="w-full" onPress={() => void save("policy")}>Guardar reglas</Button>
            {saved === "policy" && <SaveNotice message="Reglas del servidor actualizadas." />}
          </fieldset>
        </details>}
      </>}
    </div>
  </GlassModal>;
}
