"use client";

import { useEffect, useState } from "react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/ui/toast";
import { igniteApi } from "@/lib/ignite-api";
import { applySync, syncChanges, type Personal } from "@/lib/playlist-studio";
import { timeAgo } from "@/lib/formatters";
import { usePersonal } from "../../hooks/use-personal";
import { TrackSkeletonRows } from "../music-view/track-skeleton-rows";

export function PlaylistSync({list: initial, close}: {list: Personal; close: () => void}) {
  const [list] = useState(initial);
  const { selectedGuildId, isBotOnline } = useAuth();
  const { save } = usePersonal();
  const { toast } = useToast();
  const [diff, preview] = useState<ReturnType<typeof syncChanges> | null>();
  const [drop, setDrop] = useState(false);
  const [busy, wait] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!list.sync || !isBotOnline || !selectedGuildId) return null;
      const result = await igniteApi.resolvePlaylist(selectedGuildId, list.sync.url);
      if (!result.success || !result.tracks?.length || result.kind === "track") return null;
      return syncChanges(list, result.tracks, !!result.truncated);
    };
    void load().catch(() => null).then(result => { if (!cancelled) preview(result); });
    return () => { cancelled = true; };
  }, [list, attempt, selectedGuildId, isBotOnline]);
  async function persist(value: Personal) {
    wait(true);
    try {
      if (await save(value, list)) {
        toast(value.sync ? "Cambios revisados." : "La copia ya es independiente.", "success");
        close();
      }
    } finally { wait(false); }
  }
  return <GlassModal isOpen isDismissable={!busy} onClose={close} title="Sincronizar playlist"
    subtitle={list.sync && "Última revisión " + timeAgo(list.sync.checked)}
    footer={<div className="flex w-full flex-wrap justify-end gap-2">
      <Button isDisabled={busy} onPress={() => persist({...list, sync: undefined})}>Desvincular y conservar</Button>
      <Button variant="solid" isDisabled={!diff || busy} isLoading={busy} onPress={() => diff && persist(applySync(list, diff, drop))}>
        Aplicar cambios
      </Button>
    </div>}>
    {diff === undefined ? <TrackSkeletonRows /> : !diff ? <div className="space-y-3 text-sm">
      <p>No se pudo consultar la original. Tu lista sigue intacta. Comprueba el bot y los permisos del proveedor.</p>
      <Button onPress={() => { preview(undefined); retry(n => n+1); }}>Reintentar</Button>
    </div> : <div className="space-y-3 text-sm">
      {diff.truncated && <p className="text-warning">El proveedor devolvió una parte de la lista. Solo se revisarán altas.</p>}
      <p>Se añadirán {diff.added.length} al final. Se conserva tu orden y las canciones que quitaste no se volverán a añadir mientras sigan en la original.</p>
      {diff.added.map(t => <p key={t.url} className="truncate text-fg-2">+ {t.title} · {t.artist}</p>)}
      {diff.removed.length > 0 && <>
        <p>Ya no están en la original</p>
        {diff.removed.map((t,i) => <p key={i} className="truncate text-fg-2">{t.title} · {t.artist}</p>)}
        <label className="flex items-center gap-2"><input type="checkbox" checked={drop} onChange={e => setDrop(e.target.checked)} />
          Quitar también de mi lista ({diff.removed.length})</label>
      </>}
    </div>}
  </GlassModal>;
}
