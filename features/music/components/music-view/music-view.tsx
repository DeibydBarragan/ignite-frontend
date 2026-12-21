"use client";
import { Activity, useState, useMemo, useRef } from "react";
import { useArtistSupport } from "@/lib/discovery-rollout";
import { z } from "zod";
import { useAuth } from "@/context/auth-context";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useFavorites } from "@/context/favorites-context";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { useUrlImport } from "@/hooks/use-url-import";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { usePlaylists } from "@/hooks/use-playlists";
import { StationContext, useStation } from "../../hooks/use-station";
import { RadioControls } from "./radio-controls";
import { getPlaybackQuery } from "@/lib/formatters";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { useToast } from "@/components/ui/toast";
import { MusicHome } from "./music-home";
import { SavedActivity } from "./saved-activity";
import { ConnectionNotice } from "./connection-notice";
import { MusicSearchBar, detectInputPlatform } from "./music-search-bar";
import { MusicCatalogTabs } from "./music-catalog-tabs";
import { useFavoriteMatches } from "@/hooks/use-favorite-matches";
import { useCompleteLibrary } from "@/hooks/use-library-pages";
import { RadioHeader, TopSongsHeader } from "./recommendations-header";
import { Library } from "./library";
import { MusicResultsSection } from "./music-results-section";
import { MusicSearchResults } from "./music-search-results";
import type { MusicSubTab, SearchScope, TopSubTab } from "@/types/music";

export function MusicView() {
  const { selectedGuildId, guildDiscovery } = useAuth();
  const connected = guildDiscovery.status === "connected";
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const { favorites, page } = useFavorites();
  const { queueMany } = useQueueActions();
  const importUrlSong = useUrlImport();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useLocalStorage<MusicSubTab>(
    STORAGE_KEYS.musicSubtab,
    "home",
    z.enum(["home", "radio", "favorites", "top", "playlists"])
  );
  const [topSubTab, setTopSubTab] = useLocalStorage<TopSubTab>(
    STORAGE_KEYS.musicTopSubtab,
    "week",
    z.enum(["week", "month", "all"])
  );
  const [searchInput, setSearchInput] = useState("");
  const artistsEnabled = useArtistSupport();
  const [preferredScope, setSearchScope] = useLocalStorage<SearchScope>(
    STORAGE_KEYS.musicSearchScope,
    "all",
    z.enum(["all", "favorites", "youtube", "playlists", "artists"])
  );
  const searchScope = !artistsEnabled && preferredScope === "artists" ? "all" : preferredScope;
  const radioSongKey = activeTab === "radio" ? currentSong?.id : undefined;
  const isImporting = isPlayerBusy && (pendingAction === "queue" || pendingAction === "playNext");
  const detectedPlatform = useMemo(() => detectInputPlatform(searchInput.trim()), [searchInput]);
  const isUrl = detectedPlatform !== null;
  const playlistsState = usePlaylists();
  const query = searchInput.trim();
  const isSearchActive = !isUrl && query.length >= 2;
  const matches = useFavoriteMatches(favorites, page.more && isSearchActive && ["all", "favorites"].includes(searchScope) ? query : "");
  useCompleteLibrary(isSearchActive && searchScope === "playlists", playlistsState.page);
  const radio = useStation({activeTab, topSubTab, selectedGuildId: connected ? selectedGuildId : undefined, radioSongKey}, isSearchActive);
  const { station, loading: isLoadingRecs, songs: recSongs, seed: basedOnSong, refresh: refreshRecs } = radio;
  const returnY = useRef<number | null>(null);
  const searchArtist = (name: string) => {
    if ((activeTab === "favorites" || activeTab === "home") && !isSearchActive) returnY.current = window.scrollY;
    setSearchScope("artists");
    setSearchInput(name);
    catalogScrollRef.current?.scrollIntoView({ block: "start" });
  };

  const [starting, setStarting] = useState(false);
  const playAllRecs = async () => {
    if (starting || isPlayerBusy || !recSongs.length) return;
    const [first, ...rest] = recSongs;
    setStarting(true);
    try {
      const result = await importUrlSong(getPlaybackQuery(first), { skip: true });
      if (!result.success) return toast(result.message, "error");
      if (rest.length && await queueMany(rest) < rest.length) toast("Solo se pudo añadir parte de la selección.", "error");
    } finally { setStarting(false); }
  };

  const itemsPerPage = 12;
  const catalogScrollRef = useRef<HTMLDivElement | null>(null);
  const pageResetKey = `${activeTab}|${topSubTab}|${isSearchActive ? `${searchScope}|${searchInput}` : ""}`;
  const [pageState, setPageState] = useState({ key: "", page: 1 });
  const currentPage = pageState.key === pageResetKey ? pageState.page : 1;
  const setCurrentPage = (page: number) => setPageState({ key: pageResetKey, page });
  const totalPages = Math.max(1, Math.ceil(recSongs.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return recSongs.slice(start, start + itemsPerPage);
  }, [recSongs, safeCurrentPage, itemsPerPage]);
  const goToPage = (page: number) => {
    const target = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(target);
    if (catalogScrollRef.current) {
      catalogScrollRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const submitQuery = async (rawQuery: string, opts?: { next?: boolean; skip?: boolean }) => {
    if (!connected || isPlayerBusy) return;
    const query = rawQuery.trim();
    if (!query) return;
    try {
      const res = await importUrlSong(query, { next: opts?.next, skip: opts?.skip });
      if (res.success) {
        toast(res.message, "success");
        setSearchInput("");
      } else {
        toast(res.message, "error");
      }
    } catch {
      toast("Ocurrió un error al procesar la canción.", "error");
    }
  };

  const updateSearch = (value: string) => {
    if (isSearchActive && value.trim().length < 2) {
      const position = returnY.current;
      returnY.current = null;
      if (position !== null) requestAnimationFrame(() => window.scrollTo(0, position));
    }
    setSearchInput(value);
  };
  const handleTabChange = (tab: MusicSubTab) => {
    // Elegir una pestaña sale de la búsqueda y sincroniza el ámbito
    setSearchInput("");
    if (tab !== "radio") radio.select(null);
    setActiveTab(tab);
    const position = returnY.current;
    returnY.current = null;
    if (tab === activeTab && position !== null) requestAnimationFrame(() => window.scrollTo(0, position));
    if (tab === "playlists") {
      setSearchScope("playlists");
    } else if (searchScope === "playlists" || searchScope === "artists") {
      setSearchScope("all");
    }
  };
  return (
    <StationContext.Provider value={next => {
      playlistsState.closeModal();
      radio.select(next);
      handleTabChange("radio");
      catalogScrollRef.current?.scrollIntoView({ block: "start" });
    }}>
    <div className="space-y-4">
      {!connected && <ConnectionNotice state={guildDiscovery.status} />}
      <MusicSearchBar
        searchInput={searchInput}
        online={connected}
        onSearchInputChange={updateSearch}
        isUrl={isUrl}
        detectedPlatform={detectedPlatform}
        isImporting={isImporting}
        isPlayerBusy={isPlayerBusy}
        pendingAction={pendingAction}
        scope={searchScope}
        onScopeChange={setSearchScope}
        onSubmit={submitQuery}
        trailing={
          <MusicCatalogTabs
            activeTab={activeTab}
            onTabChange={handleTabChange}
            favoritesCount={page.total}
            radioSongsCount={activeTab === "radio" ? recSongs.length : 0}
            topSongsCount={activeTab === "top" ? recSongs.length : 0}
            customRadio={!!station} hasActiveRadio={!station && currentSong !== null}
            scrollRef={catalogScrollRef}
          />
        }
      />
      {connected && !isSearchActive && activeTab === "radio" && (
        <>
        <RadioControls station={station} library={playlistsState} songs={isLoadingRecs ? [] : recSongs} />
        <RadioHeader station={station}
          basedOnSong={basedOnSong}
          isLoadingRadio={isLoadingRecs}
          radioSongsCount={recSongs.length}
          isPlayerBusy={isPlayerBusy || starting}
          onRefresh={refreshRecs}
          onPlayAll={playAllRecs}
        />
        </>
      )}
      {connected && !isSearchActive && activeTab === "top" && (
        <TopSongsHeader
          topSubTab={topSubTab}
          onTopSubTabChange={setTopSubTab}
          isLoadingTop={isLoadingRecs}
          topSongsCount={recSongs.length}
          isPlayerBusy={isPlayerBusy || starting}
          onRefresh={refreshRecs}
          onPlayAll={playAllRecs}
        />
      )}
      {!connected && !isSearchActive && (activeTab === "radio" || activeTab === "top") ? (
        activeTab === "top" && !["connecting", "retrying"].includes(guildDiscovery.status) ? <SavedActivity /> : null
      ) : isSearchActive ? (
        <MusicSearchResults
          key={JSON.stringify([selectedGuildId, searchScope, query])}
          query={query}
          scope={searchScope}
          favorites={matches}
          playlistsState={playlistsState}
          onScopeChange={setSearchScope}
          onSearchArtist={searchArtist}
        />
      ) : activeTab === "favorites" ? null : station && !isLoadingRecs && !recSongs.length ? (
        <p role="status" className="glass-panel p-8 text-center text-sm text-fg-2">No hay recomendaciones disponibles. Vuelve a sintonizar o cambia la base de la radio.</p>
      ) : activeTab === "home" ? (
        <MusicHome playlists={playlistsState} navigate={tab => { if (tab === "top") setTopSubTab("week"); handleTabChange(tab); }}
          onArtist={artistsEnabled ? searchArtist : undefined} />
      ) : (
        <MusicResultsSection
          activeTab={activeTab}
          topSubTab={topSubTab}
          isLoadingRecs={isLoadingRecs}
          songsCount={recSongs.length}
          displayedSongs={recSongs}
          paginatedSongs={activeTab === "radio" ? recSongs : paginatedItems}
          radioProgress={radio.progress}
          playlistsState={playlistsState}
          searchInput={searchInput}
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          onPageChange={goToPage}
          onSearchArtist={artistsEnabled ? searchArtist : undefined}
        />
      )}
      {activeTab === "favorites" && <Activity mode={isSearchActive ? "hidden" : "visible"}>
        <Library playlists={playlistsState} onExplore={() => handleTabChange("radio")}
          onSearchArtist={artistsEnabled ? searchArtist : undefined} />
      </Activity>}
    </div>
    </StationContext.Provider>
  );
}
