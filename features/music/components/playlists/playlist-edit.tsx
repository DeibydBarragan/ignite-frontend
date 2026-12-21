"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowUp, ArrowDown, GripVertical, X, Search, CopyMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { useToast } from "@/components/ui/toast";
import { matchesLibrary } from "@/lib/saved-library";
import { moveTrack, personalList, uniqueTracks, withTracks, type Personal } from "@/lib/playlist-studio";
import { usePersonal } from "../../hooks/use-personal";
import { SaveNotice } from "@/components/ui/setting-controls";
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
  const [failed, setFailed] = useState(false);
  const unique = useMemo(() => uniqueTracks(tracks), [tracks]);
  const duplicates = tracks.length - unique.length;
  const filter = query.trim();
  const move = (from: number, to: number) => change(current => moveTrack(current, from, to));
  const dirty = list ? list.name !== name || (list.description ?? "") !== description || list.tracks !== tracks
    : !!name || !!description;
  const submit = async () => {
    if (!name.trim() || busy) return;
    setFailed(false);
    wait(true);
    const next = list ? withTracks({ ...list, name: name.trim(), description: description.trim() }, tracks)
      : personalList(name, tracks, description);
    try {
      if (await save(next, list)) {
        toast(list ? "Cambios guardados." : "Playlist creada.", "success");
        close(next);
      } else setFailed(true);
    } finally { wait(false); }
  };
  const visible = tracks.map((track, index) => ({ track, index })).filter(({ track }) =>
    matchesLibrary(filter, track.title, track.artist));
  return <GlassModal isOpen title={list ? "Editar playlist" : "Nueva playlist"} maxWidth={list ? "2xl" : "md"}
    isDismissable={!busy} onClose={() => close()} subtitle={list ? details(tracks) : "Solo tú podrás verla hasta que decidas compartirla."}
    footer={<div className="flex w-full flex-wrap items-center justify-end gap-2">
      {failed && <div className="w-full">
        <SaveNotice error message="Cambios sin guardar. Tu edición sigue aquí." />
      </div>}
      <Button isDisabled={busy} onPress={() => close()}>Cancelar</Button>
      <Button variant="solid" isLoading={busy} isDisabled={busy || !dirty || !name.trim()} onPress={submit}>
        {list ? "Guardar cambios" : "Crear playlist"}
      </Button>
    </div>}>
    <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 text-sm text-fg">
      <label className="font-medium">Nombre<input value={name} maxLength={100} onChange={e => rename(e.target.value)}
        className="ui-target glass-input mt-1.5 h-10 w-full px-3 font-normal" placeholder="Mi playlist" /></label>
      <label className="font-medium">Descripción<textarea rows={2} maxLength={500} value={description} onChange={e => describe(e.target.value)}
        className="glass-input mt-1.5 block w-full resize-y p-3 font-normal" placeholder="Opcional" /></label>
      {tracks.length > 0 && <section aria-label="Orden de las canciones" className="min-w-0 border-t border-line pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold">Canciones <span className="text-xs font-medium tabular-nums text-fg-2">{tracks.length}</span></h4>
          {duplicates > 0 && <Button variant="outline" onPress={() => change(unique)}
            title="Conservar la primera aparición de cada canción en toda la playlist">
            <CopyMinus size={15} /> Quitar repetidas ({duplicates})
          </Button>}
        </div>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-2" />
          <input className="glass-input ui-target h-10 w-full pr-3 pl-9" type="search" value={query} onChange={e => search(e.target.value)}
            placeholder="Buscar canción o artista" aria-label="Buscar para editar" />
        </div>
        <div className="my-2 flex flex-wrap items-center justify-between gap-1 text-xs leading-relaxed text-fg-2">
          {filter ? <>
            <span role="status">{visible.length} de {tracks.length} canciones</span>
            <Button variant="ghost" onPress={() => search("")}>Limpiar para reordenar</Button>
          </> : <span>Usa las flechas o arrastra una canción para cambiar el orden.</span>}
          {duplicates > 0 && <p className="w-full">Al quitar repetidas se conserva la primera aparición de cada canción de la playlist.</p>}
        </div>
        <ol className="divide-y divide-line">
          {visible.map(({track, index: i}) => <li key={i} draggable={!filter && !busy}
            onDragStart={e => { drag.current = i; e.dataTransfer.setData("text/plain", String(i)); }}
            onDragOver={e => { if (drag.current !== null) { e.preventDefault(); hover(i); } }}
            onDrop={e => {
              e.preventDefault();
              if (drag.current !== null && !filter) move(drag.current, i);
              drag.current = null; hover(undefined);
            }}
            onDragEnd={() => { drag.current = null; hover(undefined); }}
            className={"flex items-center gap-1 py-2 " + (over === i ? "bg-accent-soft" : "")}>
            {!filter && <GripVertical size={16} className="hidden shrink-0 cursor-grab text-fg-3 sm:block" />}
            <span className="w-5 shrink-0 text-center text-xs tabular-nums text-fg-2">{i+1}</span>
            <span className="min-w-0 flex-1" title={track.title + " — " + track.artist}><span className="block truncate font-medium">{track.title}</span>
              <span className="block truncate text-xs text-fg-2">{track.artist}</span></span>
            {!filter && <>
              <Button size="icon" variant="ghost" className="shrink-0" aria-label={"Subir " + track.title} isDisabled={!i} onPress={() => move(i, i-1)}><ArrowUp size={15} /></Button>
              <Button size="icon" variant="ghost" className="shrink-0" aria-label={"Bajar " + track.title} isDisabled={i === tracks.length-1}
                onPress={() => move(i, i+1)}><ArrowDown size={15} /></Button>
            </>}
            <Button size="icon" variant="ghost" className="shrink-0 hover:text-danger" aria-label={"Quitar " + track.title}
              onPress={() => change(tracks.filter((_, n) => n !== i))}><X size={15} /></Button>
          </li>)}
        </ol>
        {!visible.length && <p role="status" className="py-5 text-center text-fg-2">Sin coincidencias</p>}
      </section>}
    </fieldset>
  </GlassModal>;
}
