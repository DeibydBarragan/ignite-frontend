"use client";

import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, GripVertical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { useToast } from "@/components/ui/toast";
import { matchesLibrary } from "@/lib/saved-library";
import { moveTrack, personalList, uniqueTracks, withTracks, type Personal } from "@/lib/playlist-studio";
import { usePersonal } from "../../hooks/use-personal";
import { details } from "./personal-card";

export function PlaylistEdit({ list: initial, close }: {list?: Personal; close: (saved?: Personal) => void}) {
  const [list] = useState(initial);
  const { save } = usePersonal();
  const { toast } = useToast();
  const [name, rename] = useState(list?.name ?? "");
  const [description, describe] = useState(list?.description ?? "");
  const [tracks, change] = useState(list?.tracks ?? []);
  const [busy, wait] = useState(false);
  const [query, search] = useState("");
  const [over, hover] = useState<number>();
  const drag = useRef<number | null>(null);
  const duplicates = tracks.length - uniqueTracks(tracks).length;
  const move = (from: number, to: number) => change(current => moveTrack(current, from, to));
  const dirty = list ? list.name !== name || (list.description ?? "") !== description || list.tracks !== tracks
    : !!name || !!description;
  const submit = async () => {
    if (!name.trim() || busy) return;
    wait(true);
    const next = list ? withTracks({ ...list, name: name.trim(), description: description.trim() }, tracks)
      : personalList(name, tracks, description);
    try {
      if (await save(next, list)) {
        toast(list ? "Cambios guardados." : "Playlist creada.", "success");
        close(next);
      }
    } finally { wait(false); }
  };
  const visible = tracks.map((track, index) => ({ track, index })).filter(({ track }) =>
    matchesLibrary(query, track.title, track.artist));
  return <GlassModal isOpen title={list ? "Editar playlist" : "Nueva playlist"} maxWidth={list ? "2xl" : "md"}
    isDismissable={!busy} onClose={() => close()} subtitle={list ? details(tracks) : "Solo tú podrás verla hasta que decidas compartirla."}
    footer={<div className="flex w-full justify-end gap-2">
      <Button isDisabled={busy} onPress={() => close()}>Cancelar</Button>
      <Button variant="solid" isLoading={busy} isDisabled={busy || !dirty || !name.trim()} onPress={submit}>
        {list ? "Guardar cambios" : "Crear playlist"}
      </Button>
    </div>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-3 text-sm text-fg">
      <label>Nombre<input value={name} maxLength={100} onChange={e => rename(e.target.value)}
        className="glass-input mt-1 h-10 w-full px-3" placeholder="Mi playlist" /></label>
      <label>Descripción<textarea rows={2} maxLength={500} value={description} onChange={e => describe(e.target.value)}
        className="glass-input mt-1 w-full resize-y p-3" placeholder="Opcional" /></label>
      {duplicates > 0 && <Button onPress={() => change(uniqueTracks(tracks))}>Quitar repetidas ({duplicates})</Button>}
      {tracks.length > 0 && <>
        <input className="glass-input h-9 px-3" type="search" value={query} onChange={e => search(e.target.value)}
          placeholder="Buscar para quitar canciones" aria-label="Buscar para editar" />
        <p className="text-xs text-fg-2">{query ? "Borra la búsqueda para reordenar." : "Arrastra las canciones o usa las flechas para ordenarlas."}</p>
        <ol className="divide-y divide-line">
          {visible.map(({track, index: i}) => <li key={i} draggable={!query && !busy}
            onDragStart={e => { drag.current = i; e.dataTransfer.setData("text/plain", String(i)); }}
            onDragOver={e => { if (drag.current !== null) { e.preventDefault(); hover(i); } }}
            onDrop={e => {
              e.preventDefault();
              if (drag.current !== null && !query) move(drag.current, i);
              drag.current = null; hover(undefined);
            }}
            onDragEnd={() => { drag.current = null; hover(undefined); }}
            className={"flex items-center gap-1 py-2 " + (over === i ? "bg-accent-soft" : "")}>
            {!query && <GripVertical size={16} className="shrink-0 cursor-grab text-fg-3" />}
            <span className="w-6 text-center text-xs tabular-nums text-fg-2">{i+1}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{track.title}</span>
              <span className="block truncate text-xs text-fg-2">{track.artist}</span></span>
            {!query && <>
              <Button size="icon" variant="ghost" aria-label={"Subir " + track.title} isDisabled={!i} onPress={() => move(i, i-1)}><ArrowUp size={15} /></Button>
              <Button size="icon" variant="ghost" aria-label={"Bajar " + track.title} isDisabled={i === tracks.length-1}
                onPress={() => move(i, i+1)}><ArrowDown size={15} /></Button>
            </>}
            <Button size="icon" variant="ghost" aria-label={"Quitar " + track.title}
              onPress={() => change(tracks.filter((_, n) => n !== i))}><X size={15} /></Button>
          </li>)}
        </ol>
        {!visible.length && <p>Sin coincidencias</p>}
      </>}
    </fieldset>
  </GlassModal>;
}
