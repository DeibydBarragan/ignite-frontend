"use client";

import { useState } from "react";
import { Copy, Lock, Link2, Users } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { useGuildStore } from "@/features/guild/guild-store";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/ui/toast";
import type { Personal } from "@/lib/playlist-studio";
import { usePersonal } from "../../hooks/use-personal";

export function PlaylistShare({list, close}: {list: Personal; close: () => void}) {
  const { selectedGuildId, isBotOnline } = useAuth();
  const { save } = usePersonal();
  const { toast } = useToast();
  const [busy, wait] = useState(false);
  const { share } = list;
  const [mode, set] = useState<"server" | "link" | "private">(share?.mode ?? "private");
  const [guild, choose] = useState(share?.mode === "server" ? share.guild : selectedGuildId);
  const guildName = useGuildStore(s => s.guilds.find(g => g.id === guild)?.name);
  const url = share ? window.location.origin + "/#playlist=" + share.token : "";
  const changed = mode !== (share?.mode ?? "private") || (share?.mode === "server" && guild !== share.guild);
  const valid = mode !== "server" || (isBotOnline && !!guild && /^\d{17,20}$/.test(guild));
  async function update(revoke: boolean) {
    const token = crypto.randomUUID();
    const next: Personal["share"] = revoke || mode === "private" ? undefined :
      mode === "server" ? { mode, guild: guild ?? "", token } : { mode, token };
    wait(true);
    try {
      if (await save({ ...list, share: next }, list)) {
        set(next?.mode ?? "private");
        toast(next ? "Enlace creado. El anterior ya no funciona." : "Enlace revocado.", "success");
      }
    } finally { wait(false); }
  }
  return <GlassModal isOpen title="Compartir playlist" subtitle={list.name} onClose={close} isDismissable={!busy}>
    <fieldset className="space-y-3 text-sm" disabled={busy}>
      {(["private", "link", "server"] as const).map(value => {
        const Icon = value === "private" ? Lock : value === "server" ? Users : Link2;
        return <label key={value} className="flex cursor-pointer items-center gap-2.5">
          <input type="radio" name="acceso" checked={mode === value} className="accent-accent"
            onChange={() => { set(value); if (value === "server") choose(selectedGuildId); }} />
          <Icon size={15} />
          {value === "private" ? "Privada" : value === "link" ? "Cualquier usuario de Ignite con el enlace" : "Miembros del servidor con el enlace"}
        </label>;
      })}
      {mode === "server" && <p className="text-xs text-fg-2">{valid ? "Servidor de Discord · " + (guildName || guild) : "Selecciona un servidor conectado."}
        {selectedGuildId && guild !== selectedGuildId &&
          <Button variant="ghost" onPress={() => choose(selectedGuildId)}>Usar el servidor actual</Button>}</p>}
      <p className="text-xs leading-relaxed text-fg-2">Se necesita iniciar sesión y tener el bot disponible para abrir el enlace.
        Los destinatarios pueden escuchar y guardar una copia. Revocar el acceso impide nuevas consultas, pero no borra copias.</p>
      {url && !changed && <div className="flex items-center gap-2">
        <input readOnly aria-label="Enlace compartido" className="glass-input h-9 min-w-0 flex-1 px-2 text-xs" value={url}
          onFocus={e => e.target.select()} />
        <Button onPress={async () => {
          try { await navigator.clipboard.writeText(url); toast("Enlace copiado.", "success"); }
          catch { toast("Selecciona el enlace y cópialo manualmente.", "info"); }
        }}><Copy size={14} /> Copiar</Button>
      </div>}
      <div className="flex flex-wrap justify-end gap-2">
        {share && <Button variant="danger-soft" onPress={() => update(true)}>Revocar enlace</Button>}
        {mode !== "private" && <Button variant="solid" isDisabled={!valid || busy} onPress={() => update(false)}>
          {share ? "Reemplazar enlace" : "Crear enlace"}
        </Button>}
      </div>
    </fieldset>
  </GlassModal>;
}
