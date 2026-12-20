"use client";

import { useState } from "react";
import { ListPlus, Pencil, RefreshCw, Share2, Trash2, Plus } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PlaylistRadio } from "../music-view/radio-controls";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useGuildStore } from "@/features/guild/guild-store";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { matchesLibrary } from "@/lib/saved-library";
import { usePersonal } from "../../hooks/use-personal";
import { SongCard } from "../song-card";
import { PlaylistShare } from "./playlist-share";
import { PlaylistEdit } from "./playlist-edit";
import { PlaylistSync } from "./playlist-sync";
import { details, Mosaic } from "./personal-card";
import { PickTracks } from "./pick-tracks";

export function PersonalDetail({url, close}: {url: string; close: () => void}) {
  const { lists, remove } = usePersonal();
  const list = lists.find(p => p.url === url);
  const [mode, open] = useState<"edit" | "delete" | "share" | "sync" | "add" | null>(null);
  const [query, search] = useState("");
  const [busy, wait] = useState(false);
  const { queueMany } = useQueueActions();
  const { toast } = useToast();
  const online = useGuildStore(s => s.isBotOnline);
  const back = () => open(null);
  if (!list) return <GlassModal isOpen onClose={close} title="Playlist no disponible">Vuelve a cargar la biblioteca.</GlassModal>;
  if (mode === "edit") return <PlaylistEdit list={list} close={back} />;
  if (mode === "sync") return <PlaylistSync list={list} close={back} />;
  if (mode === "add") return <PickTracks list={list} close={back} />;
  if (mode === "share") return <PlaylistShare list={list} close={back} />;
  if (mode === "delete") return <ConfirmDialog isOpen title="¿Eliminar playlist?" onClose={back} confirmText="Eliminar playlist"
    onConfirm={async () => { if (await remove(list)) close(); }}>
    Se eliminará «{list.name}» de tu biblioteca y se revocará su enlace. El original externo se conservará.
  </ConfirmDialog>;
  const visible = list.tracks.map((track, index) => ({track, index})).filter(({track}) =>
    !query || matchesLibrary(query, track.artist, track.title));
  const enqueue = async () => {
    wait(true);
    try {
      const n = await queueMany(list.tracks);
      toast(n + " de " + list.tracks.length + " añadidas a la cola.", n === list.tracks.length ? "success" : "error");
    } finally { wait(false); }
  };
  return <GlassModal isOpen onClose={close} title={<span className="break-all">{list.name}</span>} maxWidth="3xl" subtitle={details(list.tracks)}
    footer={<div className="flex w-full flex-wrap items-center gap-2">
      <Button variant="ghost" size="icon" className="mr-auto" aria-label="Eliminar playlist" onPress={() => open("delete")}><Trash2 size={15} /></Button>
      <Button onPress={() => open("add")}><Plus size={15} /> Añadir canciones</Button>
      <Button variant="solid" isDisabled={!list.tracks.length || busy || !online} isLoading={busy} onPress={enqueue}>
        <ListPlus size={15} /> Encolar todo
      </Button>
    </div>}>
    <div className="mb-4 min-w-0 flex items-start gap-3">
      <Mosaic tracks={list.tracks} />
      <div className="min-w-0 flex-1">
        {list.description && <p className="mb-2 whitespace-pre-wrap break-words text-sm text-fg-2">{list.description}</p>}
        <div className="flex flex-wrap gap-2">
          <Button onPress={() => open("edit")}><Pencil size={14} /> Editar</Button>
          <Button onPress={() => open("share")}><Share2 size={14} /> Compartir</Button>
          <PlaylistRadio name={list.name} tracks={list.tracks} close={close} />
          {list.sync && <Button onPress={() => open("sync")}><RefreshCw size={14} /> Sincronizar</Button>}
        </div>
      </div>
    </div>
    {!!list.tracks.length && <input className="glass-input mb-2 h-9 w-full px-3 text-sm" type="search" value={query}
      onChange={e => search(e.target.value)} placeholder="Buscar dentro de la playlist" aria-label="Buscar dentro de la playlist" />}
    {!visible.length && <p className="py-6 text-center text-sm text-fg-2">{query ? "Sin coincidencias" :
      "Añade tus primeras canciones desde aquí o desde el menú de cualquier canción."}</p>}
    {visible.map(({track, index}) => <SongCard key={index + track.url} song={track} row={index + 1} />)}
  </GlassModal>;
}
