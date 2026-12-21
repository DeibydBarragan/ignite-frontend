"use client";

import { useState } from "react";
import { Undo2, ListRestart } from "lucide-react";
import { useGuildStore } from "@/features/guild/guild-store";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { syncPlayerState } from "@/hooks/use-player-sync";
import { httpRequest } from "@/lib/http";
import { musicUrl } from "@/lib/ignite-api";
import { balanceSchema } from "@/lib/social";
import { useSocial } from "../../stores/social-store";

export function BalanceButtons({disabled}: {disabled: boolean}) {
  const social = useSocial();
  const guildId = useGuildStore(s => s.selectedGuildId);
  const [pending, set] = useState(false);
  const {toast} = useToast();
  if (!social) return null;
  async function balance(undo: boolean) {
    if (pending || disabled) return;
    set(true);
    try {
      const res = await httpRequest(musicUrl("guilds/" + encodeURIComponent(guildId) + "/queue/balance"),
        balanceSchema, {method:"POST", body:JSON.stringify({undo})});
      if (!res.ok) toast(res.code === "STALE" ? "La cola cambió o terminó el plazo para deshacer." : res.error, "error");
      else if (!res.data.changed) toast("La cola ya estaba equilibrada.", "info");
      else toast(undo ? "Se recuperó el orden anterior." : "Cola equilibrada por solicitante.", "success");
      if (useGuildStore.getState().selectedGuildId === guildId) await syncPlayerState(guildId);
    } finally { set(false); }
  }
  return (
    <section aria-label="Orden de reproducción" className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button isDisabled={pending || disabled} onPress={() => balance(false)}>
          <ListRestart size={15} /> Equilibrar cola
        </Button>
        {social.canUndo && <Button variant="outline" isDisabled={pending || disabled} onPress={() => balance(true)}>
          <Undo2 size={15} /> Deshacer
        </Button>}
      </div>
      <p className="text-xs leading-relaxed text-fg-2" role="status">
        {social.adminBalance ? "Solo administradores en el canal de voz. " : "Debes estar en el canal de voz. "}
        {social.canUndo ? "Puedes deshacer durante 2 minutos si se conserva el orden." : "Alterna una vez las canciones de cada persona."}
      </p>
    </section>
  );
}
