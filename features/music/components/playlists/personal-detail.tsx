"use client";

import { useState } from "react";
import { ListPlus, Pencil, RefreshCw, Share2, Trash2, Plus, Search, ListMusic } from "lucide-react";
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
import { details, Mosaic, PlaylistAccess } from "./personal-card";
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
    if (busy || !online || !list.tracks.length) return;
    wait(true);
    try {
      const n = await queueMany(list.tracks);
      toast(n + " de " + list.tracks.length + " añadidas a la cola.", n === list.tracks.length ? "success" : "error");
    } finally { wait(false); }
  };
  const empty = !list.tracks.length;
  return <GlassModal isOpen onClose={close} maxWidth="3xl"
    icon={<Mosaic tracks={list.tracks} small />}
    title={<span className="line-clamp-2" title={list.name}>{list.name}</span>}
    subtitle={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="tabular-nums">{details(list.tracks)}</span>
      <PlaylistAccess list={list} />
    </span>}
    footer={<div className="flex w-full flex-wrap justify-end gap-2">
      <Button className="max-sm:flex-1" variant={empty ? "solid" : "glass"} onPress={() => open("add")}>
        <Plus size={16} /> Añadir canciones
      </Button>
      {!empty && <Button className="max-sm:flex-1" variant="solid" isDisabled={busy || !online} isLoading={busy} onPress={enqueue}>
        <ListPlus size={16} /> Encolar todo
      </Button>}
    </div>}>
    <div role="group" aria-label="Gestionar playlist" className="mb-4 flex flex-wrap gap-2">
      <Button onPress={() => open("edit")}><Pencil size={15} /> Editar</Button>
      <Button onPress={() => open("share")}><Share2 size={15} /> Compartir</Button>
      <PlaylistRadio name={list.name} tracks={list.tracks} close={close} compact />
      {list.sync && <Button onPress={() => open("sync")}><RefreshCw size={15} /> Sincronizar</Button>}
    </div>
    {list.description && <p className="mb-4 whitespace-pre-wrap wrap-anywhere leading-relaxed text-fg-2">{list.description}</p>}
    {empty ? <div className="flex flex-col items-center gap-2 py-8 text-center">
      <ListMusic size={24} className="text-fg-2" />
      <p className="font-semibold">Esta playlist está vacía</p>
      <p className="max-w-xs text-sm text-fg-2">Usa «Añadir canciones» para elegir tus primeros temas.</p>
    </div> : <>
      {!online && <p className="mb-3 text-xs text-fg-2">Conecta el bot para encolar esta playlist.</p>}
      <label className="relative mb-2 block">
        <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-2" />
        <input className="glass-input ui-target h-10 w-full pr-3 pl-9" type="search" value={query}
          onChange={e => search(e.target.value)} placeholder="Buscar dentro de la playlist" aria-label="Buscar dentro de la playlist" />
      </label>
      {!visible.length && <p role="status" className="py-6 text-center text-sm text-fg-2">Sin coincidencias</p>}
      {visible.map(({track, index}) => <SongCard key={index + track.url} song={track} row={index + 1} />)}
    </>}
    <div className="mt-5 border-t border-line pt-3">
      <Button variant="danger-soft" onPress={() => open("delete")}><Trash2 size={15} /> Eliminar playlist</Button>
    </div>
  </GlassModal>;
}
