"use client";

import { useRef, useContext, useEffect, useState } from "react";
import { Radio, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { CoverImage } from "@/components/ui/cover-image";
import { useAuth } from "@/context/auth-context";
import { useFavorites } from "@/context/favorites-context";
import { useCompleteLibrary } from "@/hooks/use-library-pages";
import type { usePlaylists } from "@/hooks/use-playlists";
import { igniteApi } from "@/lib/ignite-api";
import { uniqueTracks } from "@/lib/playlist-studio";
import { usePlayerStore } from "../../stores/player-store";
import { usePersonal } from "../../hooks/use-personal";
import { StationContext } from "../../hooks/use-station";
import type { Station } from "../../lib/station";
import type { Song } from "@/types/domain";
import { AddToPlaylist } from "../playlists/add-to-playlist";

type Library = ReturnType<typeof usePlaylists>;
type Mode = Station["mode"];

export function PlaylistRadio({name, tracks, close}: {name: string; tracks: Song[]; close: () => void}) {
  const start = useContext(StationContext);
  if (!start || !tracks.length) return null;
  return <Button onPress={() => { close(); start({name, tracks, mode: "playlist"}); }}>
    <Radio size={15} /> Radio de playlist
  </Button>;
}

function Songs({choose}: {choose: (song: Song) => void}) {
  const {favorites} = useFavorites();
  const current = usePlayerStore(s => s.currentSong);
  const [text, edit] = useState("");
  const query = text.trim();
  const [data, set] = useState<{query: string; results: Song[]}>();
  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const results = await igniteApi.searchVideos(query, 12, controller.signal);
      if (!controller.signal.aborted) set({query, results});
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
  const songs = query.length < 2 ? uniqueTracks(current ? [current, ...favorites] : favorites).slice(0, 12)
    : data?.query === query ? data.results : undefined;
  return <>
    <input type="search" className="glass-input mb-3 h-10 w-full px-3 text-sm" maxLength={100} value={text}
      placeholder="Buscar una canción para la radio" aria-label="Buscar canción base" onChange={e => edit(e.target.value)} />
    {!songs ? <p role="status">Buscando…</p> : !songs.length ?
      <p className="text-sm text-fg-2">{query.length < 2 ? "Escribe al menos dos letras." : "No se encontraron canciones."}</p>
      : songs.map(s => <button key={s.url || s.id} type="button" onClick={() => choose(s)}
        className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-raised">
        <CoverImage src={s.albumArt} alt="" sizes="40px" className="size-10 shrink-0 rounded-lg" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{s.title}</span>
          <span className="block truncate text-xs text-fg-2">{s.artist}</span>
        </span>
      </button>)}
  </>;
}

function Lists({library, choose}: {library: Library; choose: (station: Station) => void}) {
  const {selectedGuildId} = useAuth();
  const {lists, loading} = usePersonal();
  const [busy, pending] = useState(false);
  const [failed, error] = useState(false);
  useCompleteLibrary(true, library.page);
  const all = [...lists, ...library.playlists];
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (!all.length) return <p className="text-sm text-fg-2">{loading || library.isLoading ?
    "Cargando playlists…" : "Crea o guarda una playlist para usarla como base."}</p>;
  return <>
    {failed && <p role="alert" className="text-sm text-warning">No se pudo abrir esta lista. Inténtalo de nuevo.</p>}
    {all.map(list => <button type="button" key={list.url} disabled={busy || (!list.tracks.length && list.url.startsWith("ignite:"))}
      className="flex w-full items-center gap-2 rounded-xl p-3 text-sm hover:bg-raised disabled:opacity-50"
      onClick={async () => {
        const controller = new AbortController();
        request.current = controller;
        pending(true);
        const tracks = list.tracks.length ? list.tracks : (await igniteApi.resolvePlaylist(selectedGuildId, list.url)).tracks;
        if (controller.signal.aborted) return;
        pending(false);
        if (!tracks?.length) return error(true);
        choose({ mode: "playlist", name: list.name, tracks });
      }}>
      <Radio size={16} /><span className="truncate">{list.name}</span>
      <span className="ml-auto text-xs text-fg-2">{list.tracks.length || "Enlace"}</span>
    </button>)}
  </>;
}

export function RadioControls({station, songs, library}: {station: Station | null; songs: Song[]; library: Library}) {
  const start = useContext(StationContext);
  const [picker, show] = useState<Mode | null>(null);
  const [saving, save] = useState<Song[]>();
  const choose = (value: Station | null) => { show(null); start?.(value); };
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex max-w-full flex-wrap gap-1 rounded-2xl border border-line bg-raised p-1" role="group" aria-label="Origen de la radio">
      {([["live","En vivo"], ["song","Desde canción"], ["playlist","Desde playlist"]] as const).map(([mode,label]) =>
        <button key={mode} type="button" aria-pressed={(station?.mode ?? "live") === mode}
          onClick={() => mode === "live" ? choose(null) : show(mode)}
          className="rounded-full px-2 py-1.5 text-xs font-medium text-fg-2 hover:text-fg aria-pressed:bg-accent aria-pressed:text-accent-ink sm:px-3">
          {label}
        </button>)}
    </div>
    {!!songs.length && <Button onPress={() => save(songs)}><ListPlus size={15} /> Guardar como playlist</Button>}
    {saving && <AddToPlaylist songs={saving} close={() => save(undefined)} />}
    {picker && <GlassModal isOpen onClose={() => show(null)} maxWidth="md"
      title={picker === "song" ? "Radio de canción" : "Radio de playlist"}
      subtitle="Elige la base para ver recomendaciones antes de reproducir.">
      {picker === "song" ? <Songs choose={s => choose({ mode: "song", tracks: [s], name: s.title })} />
        : <Lists library={library} choose={choose} />}
    </GlassModal>}
  </div>;
}
