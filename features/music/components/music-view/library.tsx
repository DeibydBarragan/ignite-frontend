"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { useSaved } from "@/context/saved-library-context";
import { useFavorites } from "@/context/favorites-context";
import { useCompleteLibrary } from "@/hooks/use-library-pages";
import type { usePlaylists } from "@/hooks/use-playlists";
import { matchesBookmark, matchesLibrary, playlistKey, savedKey, type Bookmark } from "@/lib/saved-library";
import { CatalogNavigation } from "../artists/catalog-navigation";
import { BookmarkButton } from "../bookmark-button";
import { LibraryPlaylists } from "./library-playlists";
import { FavoritesLibrary } from "./favorites-library";

const tabs = { all: "Todo", song: "Canciones", artist: "Artistas", album: "Álbumes", playlist: "Playlists" };
type Tab = keyof typeof tabs;
type Props = {
  playlists: ReturnType<typeof usePlaylists>;
  onSearchArtist?: (name: string) => void;
  onExplore: () => void;
};

function Item({ item, open }: {item: Bookmark; open: () => void}) {
  const name = item.kind === "album" ? item.value.title : item.value.name;
  const cover = item.kind === "artist" ? item.value.image : item.value.cover;
  const detail = item.kind === "artist" ? "Artista" : item.kind === "album"
    ? item.value.artists.map(a => a.name).join(", ") || "Álbum"
    : item.value.url.startsWith("ignite:") ? "Personal" : item.value.source === "spotify" ? "Spotify" : "YouTube";
  return (
    <div className="glass-card flex min-w-0 items-center gap-2 p-2.5">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left hover:text-accent" onClick={open}>
        <CoverImage src={cover || ""} alt="" sizes="56px"
          className={"size-14 shrink-0 " + (item.kind === "artist" ? "rounded-full" : "rounded-lg")} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className="block truncate text-xs text-fg-2">{detail}</span>
        </span>
      </button>
      {!(item.kind === "playlist" && item.value.url.startsWith("ignite:")) && <BookmarkButton item={item} small />}
    </div>
  );
}

export function Library({ playlists, onSearchArtist, onExplore }: Props) {
  const { bookmarks, loading, error, retry } = useSaved();
  const { favorites, page } = useFavorites();
  const [tab, setTab] = useState<Tab>("all");
  const [input, setInput] = useState("");
  const query = useDeferredValue(input.trim());
  const showSongs = tab === "all" || tab === "song";
  const searchLists = !!query && (tab === "all" || tab === "playlist");
  useCompleteLibrary(!!query && showSongs, page);
  useCompleteLibrary(searchLists, playlists.page);
  const songs = query ? favorites.filter(s => matchesLibrary(query, s.title, s.artist, s.source)) : favorites;
  const lists = new Map(playlists.playlists.map(p => [playlistKey(p.url), p]));
  const entries: Bookmark[] = bookmarks.map(item => {
    if (item.kind !== "playlist") return item;
    const key = playlistKey(item.value.url);
    const imported = lists.get(key);
    lists.delete(key);
    return imported ? { kind: "playlist", value: imported } : item;
  });
  if (searchLists) for (const value of lists.values()) entries.push({ kind: "playlist", value });
  const results = entries.filter(b => (tab === "all" || tab === b.kind) && (!query || matchesBookmark(b, query)));
  const searching = query && ((showSongs && !page.error && (page.more || page.pending)) ||
    (searchLists && !playlists.page.error && (playlists.page.more || playlists.page.pending)));
  const empty = !(searchLists && playlists.page.error) && !loading && !error && !searching && !results.length &&
    (!showSongs || (!songs.length && !page.pending && !page.error));

  return (
    <CatalogNavigation playlists={playlists} onSearchArtist={name => onSearchArtist?.(name)}>
      {(hidden, onArtist, open) => <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filtrar biblioteca" className="flex flex-wrap gap-1">
            {(Object.keys(tabs) as Tab[]).map(t => (
              <button key={t} type="button" aria-label={"Filtrar biblioteca por " + tabs[t]} aria-pressed={tab === t} onClick={() => setTab(t)}
                className="rounded-full px-3 py-2 text-xs font-medium text-fg-2 hover:bg-raised aria-pressed:bg-accent-soft aria-pressed:text-accent">
                {tabs[t]}
              </button>
            ))}
          </div>
          <label className="glass-panel focus-within:ring-2 focus-within:ring-accent flex w-full items-center gap-2 px-3 py-2 text-fg-2 md:w-80">
            <Search size={16} />
            <input type="search" placeholder="Buscar en mi biblioteca" aria-label="Buscar en mi biblioteca"
              className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none"
              value={input} onChange={e => setInput(e.target.value)} />
          </label>
        </div>
        {loading && <div role="status" aria-label="Cargando biblioteca"><Skeleton className="h-16" /></div>}
        {error && <p className="text-sm text-fg-2">No se pudieron cargar las colecciones. <Button onPress={retry}>Reintentar</Button></p>}
        {searchLists && playlists.page.error && <Button onPress={playlists.page.next}>Reintentar búsqueda de playlists</Button>}
        {searching && <p className="text-xs text-fg-2" role="status">Buscando en tu biblioteca…</p>}
        {empty && <div className="glass-panel space-y-3 p-8 text-center text-sm text-fg-2">
          {query ? "Sin coincidencias en tu biblioteca." : showSongs ? <>
            <h4 className="font-medium text-fg">Aún no tienes canciones favoritas</h4>
            <p>Usa la estrella para guardar canciones, artistas, álbumes o playlists.</p>
            <Button onPress={onExplore}>Sintonizar radio en vivo</Button>
          </> : "Aún no has guardado elementos en esta sección."}
        </div>}
        {(["artist", "album", "playlist"] as const).map(kind => {
          const items = results.filter(b => b.kind === kind);
          if (!items.length) return null;
          return <section key={kind} className="space-y-2">
            <h3 className="text-sm font-semibold text-fg">{tabs[kind]} · {items.length}</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map(item => <Item key={savedKey(item)} item={item} open={() => {
                if (item.kind === "artist") onArtist(item.value);
                if (item.kind === "album") open({ type: "album", release: item.value });
                if (item.kind === "playlist") void playlists.openPlaylist(item.value);
              }} />)}
            </div>
          </section>;
        })}
        {showSongs && (!!songs.length || page.error || page.pending) &&
          <FavoritesLibrary key={query} hidden={hidden} onArtist={onSearchArtist} matches={query ? songs : undefined} />}
        {!hidden && playlists.selected && <LibraryPlaylists playlists={playlists} />}
      </>}
    </CatalogNavigation>
  );
}
