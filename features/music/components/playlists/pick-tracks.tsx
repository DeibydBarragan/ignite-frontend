"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { useFavorites } from "@/context/favorites-context";
import { useCompleteLibrary } from "@/hooks/use-library-pages";
import { useGuildStore } from "@/features/guild/guild-store";
import { igniteApi } from "@/lib/ignite-api";
import { matchesLibrary } from "@/lib/saved-library";
import { songKey, uniqueTracks, withTracks, type Personal } from "@/lib/playlist-studio";
import type { Song } from "@/types/domain";
import { usePersonal } from "../../hooks/use-personal";
import { LibraryMore } from "../music-view/library-more";

export function PickTracks({list: initial, close}: {list: Personal; close: () => void}) {
  const [list] = useState(initial);
  const { favorites, page } = useFavorites();
  const { save } = usePersonal();
  const online = useGuildStore(s => s.isBotOnline);
  const [query, search] = useState("");
  const [busy, wait] = useState(false);
  const [options, results] = useState<Song[]>();
  const [selected, select] = useState<Song[]>([]);
  useCompleteLibrary(!!query.trim(), page);
  const seen = new Set(list.tracks.map(songKey));
  const chosen = new Set(selected.map(songKey));
  const tracks = uniqueTracks(options ?? favorites.filter(t => matchesLibrary(query, t.title, t.artist)));
  const submit = async () => {
    wait(true);
    try {
      if (await save(withTracks(list, [...list.tracks, ...selected]), list)) close();
    } finally { wait(false); }
  };
  return <GlassModal isOpen title="Añadir canciones" subtitle={list.name} onClose={close} maxWidth="lg" isDismissable={!busy}
    footer={<Button variant="solid" isDisabled={!selected.length || busy} onPress={submit}>Añadir selección ({selected.length})</Button>}>
    <form className="mb-3 flex gap-2" onSubmit={async e => {
      e.preventDefault();
      if (busy || !online || query.trim().length < 2) return;
      wait(true);
      try { results(await igniteApi.searchVideos(query, 15)); } finally { wait(false); }
    }}>
      <input type="search" maxLength={100} disabled={busy} className="glass-input h-9 min-w-0 flex-1 px-3 text-sm"
        aria-label="Filtrar favoritos o buscar en YouTube" placeholder="Título o artista" value={query}
        onChange={e => { search(e.target.value); results(undefined); }} />
      <Button type="submit" isLoading={busy} isDisabled={!online || busy || query.trim().length < 2}>Buscar en YouTube</Button>
    </form>
    <p className="mb-2 text-xs text-fg-2">{options ? "YouTube" : "Mis favoritos"}</p>
    {tracks.map(t => {
      const key = songKey(t);
      return <label key={key} className="flex items-center gap-3 border-t border-line py-2 text-sm">
        <input type="checkbox" className="accent-accent" checked={seen.has(key) || chosen.has(key)}
          disabled={busy || seen.has(key)} onChange={e =>
            select(e.target.checked ? [...selected,t] : selected.filter(s => songKey(s) !== key))} />
        <span className="min-w-0 flex-1"><span className="block truncate">{t.title}</span>
          <span className="block truncate text-xs text-fg-2">{t.artist}</span></span>
        {seen.has(key) && <span className="text-xs text-fg-2">Ya añadida</span>}
      </label>;
    })}
    {!tracks.length && !busy && <p className="py-3 text-sm text-fg-2">No hay canciones disponibles para esta búsqueda.</p>}
    {!options && <LibraryMore page={page} count={favorites.length} label="favoritos" paused={!!query} />}
  </GlassModal>;
}
