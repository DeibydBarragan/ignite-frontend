"use client";

import { StationContext } from "../hooks/use-station";
import { useContext, useState, type MouseEvent } from "react";
import dynamic from "next/dynamic";
import { ChevronUp, ChevronDown, Trash2, Radio, Sparkles, Ellipsis, Link2, ListMusic, ListPlus, Play, Plus, Star, UserRound, Disc3 } from "lucide-react";
import { useFavorites } from "@/context/favorites-context";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { useToast } from "@/components/ui/toast";
import { GlassModal } from "@/components/ui/glass-modal";
import { useGuildStore } from "@/features/guild/guild-store";
import { getSongExternalUrl } from "@/lib/formatters";
import { AddToPlaylist } from "./playlists/add-to-playlist";
import type { ArtistAction, CreditedSong, Release } from "../lib/artist-catalog";

const GeneratePlaylist = dynamic(() => import("./playlists/generate-playlist").then(m => m.GeneratePlaylist));

interface Props {
  song: CreditedSong;
  onArtist?: ArtistAction;
  album?: Release;
  blocked: boolean;
  queue?: { up?: () => void; down?: () => void; remove: () => void };
}

export function useSongMenu(props: Props | null) {
  const [open, setOpen] = useState(false);
  if (!props) return { context: undefined, menu: null, show: () => {} };
  const context = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };
  const menu = <>
    <button type="button" onClick={context} aria-haspopup="dialog" aria-expanded={open}
      aria-label={"Más opciones de " + props.song.title}
      className="grid size-11 sm:size-8 shrink-0 place-items-center rounded-lg text-fg-2 hover:bg-raised hover:text-fg">
      <Ellipsis size={17} />
    </button>
    {open && <SongMenu {...props} close={() => setOpen(false)} />}
  </>;
  return { context, menu, show: () => setOpen(true) };
}

function SongMenu({ song, onArtist, blocked, album, queue, close }: Props & {close: () => void}) {
  const start = useContext(StationContext);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();
  const { playSong, playNext, addToQueue } = useQueueActions();
  const online = useGuildStore(s => s.isBotOnline);
  const [adding, setAdding] = useState(false);
  const [generating, generate] = useState(false);
  if (generating) return <GeneratePlaylist song={song} close={close} />;
  if (adding) return <AddToPlaylist songs={[song]} close={close} />;
  const fav = isFavorite(song.id) || isFavorite(song.url);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getSongExternalUrl(song));
      toast("Enlace copiado.", "success");
    } catch { toast("No se pudo copiar el enlace.", "error"); }
  };
  const actions = [
    { label: "Reproducir ahora", icon: Play, run: () => playSong(song), playback: true },
    { label: "Reproducir a continuación", icon: ListPlus, run: () => playNext(song), playback: true },
    { label: "Añadir a la cola", icon: Plus, run: () => addToQueue(song), playback: true },
    { label: fav ? "Quitar de favoritos" : "Guardar en favoritos", icon: Star, run: () => toggleFavorite(song) },
    { label: "Añadir a playlist", icon: ListMusic, run: () => setAdding(true), keep: true },
    ...(start ? [{ label: "Radio de canción", icon: Radio,
      run: () => start({ mode: "song", name: song.title, tracks: [song] }) }] : []),
    { label: "Crear playlist desde esta canción", icon: Sparkles, run: () => generate(true), keep: true },
    ...(onArtist ? [{ label: "Ver artista", icon: UserRound,
      run: () => onArtist(song.artists?.[0] ?? { name: song.artist }) }] : []),
    ...(album ? [{ label: "Ver álbum", icon: Disc3,
      run: () => document.getElementById("music-catalog-top")?.scrollIntoView() }] : []),
    { label: "Copiar enlace", icon: Link2, run: copy },
  ];
  return (
    <GlassModal isOpen onClose={close} title={song.title} subtitle={song.artist} maxWidth="sm">
      {!online && <p className="mb-2 text-xs text-fg-2">Conecta el bot para reproducir o encolar.</p>}
      {queue && <div role="group" aria-label="Orden de la cola" className="mb-1 border-b border-line pb-1 sm:hidden">
        {[
          {label: "Subir en la cola", icon: ChevronUp, run: queue.up},
          {label: "Bajar en la cola", icon: ChevronDown, run: queue.down},
          {label: "Eliminar de la cola", icon: Trash2, run: queue.remove},
        ].map(({label, icon: Icon, run}) => (
          <button key={label} type="button" disabled={blocked || !run || !online} onClick={() => { close(); run?.(); }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 text-sm last:text-danger hover:bg-raised disabled:opacity-40">
            <Icon size={16} />{label}
          </button>
        ))}
      </div>}
      {actions.map(({ label, icon: Icon, ...action }) => (
        <button type="button" key={label} disabled={"playback" in action && (blocked || !online)}
          onClick={async () => {
            if (!("keep" in action)) close();
            try { await action.run(); } catch { /* La cola informa del error. */ }
          }}
          className="ui-target flex w-full items-center gap-3 rounded-xl p-2.5 text-sm text-fg hover:bg-raised disabled:opacity-40">
          <Icon size={16} />{label}
        </button>
      ))}
    </GlassModal>
  );
}
