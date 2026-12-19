"use client";

import type { Song } from "@/types/domain";
import type { MusicSubTab, TopSubTab } from "@/types/music";
import type { usePlaylists } from "@/hooks/use-playlists";
import type { SearchProgress } from "../../hooks/use-paged-search";
import { SearchFooter } from "./search-footer";
import { SongCard, SongCardSkeleton } from "../song-card";
import { FavoritesLibrary } from "./favorites-library";
import { PlaylistsView } from "../playlists/playlists-view";
import { Pagination } from "./pagination";
import { SongGridSkeleton } from "@/components/ui/view-skeletons";
import { SONG_GRID } from "@/components/ui/grids";
import { Star, Radio, Trophy, Music2 } from "lucide-react";

export interface MusicResultsSectionProps {
  activeTab: MusicSubTab;
  radioProgress: SearchProgress;
  topSubTab: TopSubTab;
  favoritesCount: number;
  isLoadingFavorites: boolean;
  isLoadingRecs: boolean;
  songsCount: number;
  displayedSongs: Song[];
  paginatedSongs: Song[];
  searchInput: string;
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onExploreSuggestions: () => void;
  onSearchArtist?: (name: string) => void;
  playlistsState: ReturnType<typeof usePlaylists>;
}

const EMPTY_PANEL = "p-12 text-center glass-panel";
const EMPTY_TITLE = "text-sm font-medium text-fg";
const EMPTY_TEXT = "text-xs text-fg-2 mt-1 max-w-md mx-auto";

export function MusicResultsSection({
  activeTab,
  radioProgress,
  topSubTab,
  favoritesCount,
  isLoadingFavorites,
  isLoadingRecs,
  songsCount,
  displayedSongs,
  paginatedSongs,
  searchInput,
  currentPage,
  totalPages,
  itemsPerPage,
  onPageChange,
  onExploreSuggestions,
  onSearchArtist,
  playlistsState,
}: MusicResultsSectionProps) {
  if (activeTab === "playlists") {
    return <PlaylistsView playlistsState={playlistsState} />;
  }

  if (activeTab === "favorites") {
    if (isLoadingFavorites || favoritesCount > 0) return <FavoritesLibrary onArtist={onSearchArtist} />;

    if (favoritesCount === 0) {
      return (
        <div className={EMPTY_PANEL}>
          <Star size={16} strokeWidth={1.5} className="mx-auto text-fg-3 mb-3" />
          <h4 className={EMPTY_TITLE}>Aún no tienes canciones favoritas</h4>
          <p className={EMPTY_TEXT}>
            Presiona el botón <span className="font-medium text-fg">Favorito</span> en Discord mientras escuchas música, o guarda canciones desde la radio o el top.
          </p>
          <button
            type="button"
            onClick={onExploreSuggestions}
            className="mt-4 px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Radio size={14} strokeWidth={1.5} />
            <span>Sintonizar radio en vivo</span>
          </button>
        </div>
      );
    }
  }

  if (activeTab === "radio") {
    if (isLoadingRecs) {
      return <SongGridSkeleton />;
    }

    if (songsCount === 0) {
      return (
        <div className={EMPTY_PANEL}>
          <Radio size={16} strokeWidth={1.5} className="mx-auto text-fg-3 mb-3" />
          <h4 className={EMPTY_TITLE}>La radio en vivo se activa con la música</h4>
          <p className={EMPTY_TEXT}>
            No hay ninguna canción sonando ahora mismo en el bot. Pon una canción en Discord o desde el buscador para generar una radio con temas afines.
          </p>
        </div>
      );
    }
  }

  if (activeTab === "top") {
    if (isLoadingRecs) {
      return <SongGridSkeleton />;
    }

    if (songsCount === 0) {
      return (
        <div className={EMPTY_PANEL}>
          <Trophy size={16} strokeWidth={1.5} className="mx-auto text-fg-3 mb-3" />
          <h4 className={EMPTY_TITLE}>
            Aún no hay reproducciones en el {topSubTab === "week" ? "top semanal" : topSubTab === "month" ? "top mensual" : "top histórico"}
          </h4>
          <p className={EMPTY_TEXT}>
            Cada canción que tú o tus amigos escuchen en Discord sumará reproducciones y aparecerá aquí automáticamente.
          </p>
        </div>
      );
    }
  }

  if (displayedSongs.length === 0) {
    return (
      <div className={EMPTY_PANEL}>
        <Music2 size={16} strokeWidth={1.5} className="mx-auto text-fg-3 mb-2" />
        <h4 className={EMPTY_TITLE}>
          Sin resultados para &ldquo;{searchInput}&rdquo;
        </h4>
        <p className="text-xs text-fg-2 mt-1">
          Puedes pegar un enlace directo de Spotify o YouTube para reproducirlo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={SONG_GRID}>
        {paginatedSongs.map((song) => (
          <SongCard key={song.id} song={song} onArtist={onSearchArtist ? artist => onSearchArtist(artist.name) : undefined} />
        ))}
        {activeTab === "radio" && radioProgress.pending &&
          Array.from({ length: 6 }, (_, i) => <SongCardSkeleton key={i} />)}
      </div>

      {activeTab === "radio" ? (
        <SearchFooter progress={radioProgress} paused={false} count={displayedSongs.length} radio />
      ) : displayedSongs.length > itemsPerPage && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={displayedSongs.length}
          itemsPerPage={itemsPerPage}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
