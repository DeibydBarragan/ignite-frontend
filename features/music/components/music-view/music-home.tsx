"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useSaved } from "@/context/saved-library-context";
import { useFavorites } from "@/context/favorites-context";
import { useLibraryPages } from "@/hooks/use-library-pages";
import type { usePlaylists } from "@/hooks/use-playlists";
import { savedHistoryPage } from "@/lib/favorites-service";
import { playlistKey } from "@/lib/saved-library";
import { defaultLayout, groupHistory, homeLists, sectionTitles, type SectionId } from "@/lib/music-home";
import type { MusicSubTab } from "@/types/music";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { GlassModal } from "@/components/ui/glass-modal";
import { usePlayerStore } from "../../stores/player-store";
import { SongCard } from "../song-card";
import { HomeControls } from "./home-controls";
import { HomeFeed, HomeSkeleton, HomeSongs } from "./home-feed";
import { LibraryMore } from "./library-more";
import { LibraryPlaylists } from "./library-playlists";

type Artist = ReturnType<typeof groupHistory>["artists"][number];
interface Props {
  playlists: ReturnType<typeof usePlaylists>;
  navigate: (tab: MusicSubTab) => void;
  onArtist?: (name: string) => void;
}

function ArtistList({ items, choose }: { items: Artist[]; choose: (artist: Artist) => void }) {
  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {items.map(a => (
        <button type="button" key={a.key} onClick={() => choose(a)} className="group min-w-0 text-center">
          <CoverImage src={a.songs[0].albumArt} alt={a.name} sizes="128px"
            className="mx-auto aspect-square w-4/5 max-w-32 rounded-full ring-accent group-hover:ring-2" />
          <span className="mt-2 block truncate text-sm font-semibold text-fg group-hover:text-accent">{a.name}</span>
          <span className="text-xs text-fg-2">{a.count === 1 ? "1 solicitud" : a.count + " solicitudes"}</span>
        </button>
      ))}
    </div>
  );
}

export function MusicHome({ playlists, navigate, onArtist }: Props) {
  const { user, selectedGuildId, guildDiscovery } = useAuth();
  const { bookmarks, prefs, loading, error, retry } = useSaved();
  const { favorites, page } = useFavorites();
  const [more, show] = useState<"recent" | "artists" | "playlists" | Artist | null>(null);
  const current = usePlayerStore(s => s.currentSong);
  const online = guildDiscovery.status === "connected" && !!selectedGuildId;
  const visible = (prefs.home ?? defaultLayout).filter(s => s.visible);
  const uid = user?.id ?? "";
  const needsHistory = visible.some(s => s.id === "recent" || s.id === "artists");
  const read = useCallback((offset: number, signal: AbortSignal) =>
    savedHistoryPage(uid, "", offset, signal), [uid]);
  const history = useLibraryPages(needsHistory ? uid : "", read);
  const track = current?.trackId || current?.id;
  const previousTrack = useRef(track);
  const { reload } = history;
  useEffect(() => {
    if (!needsHistory || !uid) return;
    const refresh = () => { if (!document.hidden) void reload(); };
    const timer = previousTrack.current !== track ? window.setTimeout(refresh, 1500) : undefined;
    previousTrack.current = track;
    window.addEventListener("focus", refresh);
    return () => { window.clearTimeout(timer); window.removeEventListener("focus", refresh); };
  }, [uid, needsHistory, track, reload]);
  const { recent, artists } = groupHistory(history.items.slice(0, 48));
  const lists = homeLists(playlists.playlists, bookmarks.flatMap(b => b.kind === "playlist" ? [b.value] : []),
    playlistKey, prefs.lastPlaylist);
  const choose = (artist: Artist) => show(artist);

  const all = (id: SectionId) => {
    if (id === "popular") navigate("top");
    else if (id === "radio" || id === "favorites") navigate(id);
    else show(id);
  };
  const listGrid = (limit?: number) => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {lists.slice(0, limit).map(list => (
        <button key={playlistKey(list.url)} type="button" className="group min-w-0 text-left" onClick={() => {
          show(null);
          void playlists.openPlaylist(list);
        }}>
          <CoverImage src={list.cover} alt={list.name} className="aspect-square rounded-xl" />
          <span className="mt-2 block truncate text-sm font-semibold text-fg group-hover:text-accent">{list.name}</span>
          <span className="text-xs text-fg-2">{list.url.startsWith("ignite:") ? "Personal" :
            list.source === "spotify" ? "Spotify" : "YouTube"}</span>
        </button>
      ))}
    </div>
  );
  const section = (id: SectionId) => {
    if (id === "popular" || id === "radio") {
      if (!online) return <p className="text-sm text-fg-2">Disponible cuando el bot se conecte al servidor.</p>;
      if (id === "radio" && !current) return <p className="text-sm text-fg-2">Pon una canción para activar la radio.</p>;
      return <HomeFeed key={selectedGuildId + id + (current?.id ?? "")} guild={selectedGuildId}
        radio={id === "radio"} onArtist={onArtist} />;
    }
    if (id === "playlists") {
      if (playlists.isLoading || loading) return <HomeSkeleton rows />;
      if (playlists.page.error) return <Button onPress={playlists.page.next}>Reintentar carga de playlists</Button>;
      return lists.length ? listGrid(6) : <Button onPress={() => navigate("playlists")}>Importar playlist</Button>;
    }
    if (id === "favorites") {
      if (page.pending && !favorites.length) return <HomeSkeleton />;
      if (page.error) return <Button onPress={page.next}>Reintentar carga de favoritos</Button>;
      return favorites.length ? <HomeSongs songs={favorites} onArtist={onArtist} /> :
        <p className="text-sm text-fg-2">Usa la estrella de una canción para guardarla aquí.</p>;
    }
    if (history.page.pending && !history.items.length) return <HomeSkeleton rows={id === "artists"} />;
    if (history.page.error && !history.items.length) return id === "recent" || !visible.some(s => s.id === "recent")
      ? <Button onPress={history.page.next}>Reintentar carga del historial</Button> : null;
    if (id === "artists") return artists.length ? <ArtistList items={artists.slice(0, 6)} choose={choose}/> :
      visible.some(s => s.id === "recent") ? null : <p className="text-sm text-fg-2">Aquí verás los artistas que más pidas.</p>;
    return recent.length ? <HomeSongs songs={recent} onArtist={onArtist} /> :
      <p className="text-sm text-fg-2">Cuando se reproduzca una canción que pidas, aparecerá aquí.</p>;
  };
  return (
    <div className="space-y-7 pb-4 pt-2">
      <HomeControls name={user?.username || "Usuario"} last={lists[0]} navigate={navigate} open={playlists.openPlaylist}
        live={current?.title} online={online} />
      {error && <Button onPress={retry}>Reintentar carga de preferencias y colecciones</Button>}
      {visible.map(({ id }) => {
        const content = section(id);
        if (!content) return null;
        const available = { recent: recent.length, artists: artists.length, playlists: lists.length,
          favorites: page.total, popular: online, radio: online && current };
        const note = id === "recent" ? "Canciones que pediste y llegaron a reproducirse" : id === "artists"
          ? history.items.length === 1 ? "Según tu última solicitud" : history.items.length ? "Según tus últimas " + Math.min(history.items.length, 48) + " solicitudes" : "" : id === "popular" ? "Últimos 7 días" : "";
        return <section key={id} aria-label={sectionTitles[id]} className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold tracking-tight text-fg sm:text-xl">{sectionTitles[id]}</h3>
              {note && <p className="text-xs text-fg-2">{note}</p>}
            </div>
            {!!available[id] && <Button variant="ghost" className="shrink-0" onPress={() => all(id)}>
              Ver todo <ChevronRight size={14}/>
            </Button>}
          </div>
          {content}
        </section>;
      })}
      {more && <GlassModal isOpen onClose={() => show(null)} maxWidth="4xl"
        title={typeof more === "string" ? sectionTitles[more] : more.name}>
        {more === "recent" ? <>
          {history.items.map(({ id, song }, i) => <SongCard key={id} song={song} row={i + 1} />)}
          <LibraryMore page={history.page} count={history.items.length} label="solicitudes" paused />
        </> : more === "artists" ? <ArtistList items={artists} choose={choose} />
          : more === "playlists" ? <>
            {listGrid()}
            {(playlists.page.more || playlists.page.error) && <LibraryMore page={playlists.page}
              count={playlists.playlists.length} label="playlists importadas" paused />}
          </> : <>
            {online && onArtist && <Button className="mb-3" onPress={() => { show(null); onArtist(more.name); }}>
              Buscar perfil del artista
            </Button>}
            {more.songs.map((song, i) => <SongCard key={song.url} song={song} row={i + 1} />)}
          </>}
      </GlassModal>}
      {playlists.selected && <LibraryPlaylists playlists={playlists} />}
    </div>
  );
}
