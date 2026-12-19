"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Song } from "@/types/domain";
import { useAuthCore } from "@/context/auth-context";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { usePlaylistFavorites } from "@/hooks/use-playlist-favorites";
import { favoritePage, favoriteKeys, rankedFavorites, insertFavorite, deleteFavorite } from "@/lib/favorites-service";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useLibraryPages, type LibraryPage } from "@/hooks/use-library-pages";
import { orderSchema, readAll, PAGE_SIZE, type LibraryOrder } from "@/lib/library-pages";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { useToast } from "@/components/ui/toast";
import { logger } from "@/lib/logger";

export interface FavoritesContextValue {
  favorites: Song[];
  page: LibraryPage;
  order: LibraryOrder;
  setOrder: (next: LibraryOrder) => void;
  isLoadingFavorites: boolean;
  playingAll: boolean;
  isFavorite: (songIdOrUrl: string) => boolean;
  toggleFavorite: (song: Song) => Promise<void>;
  importPlaylistToFavorites: (input: {
    name: string;
    url: string;
  }) => Promise<{ added: number; skipped: number; total: number; error: string | null }>;
  removePlaylistFromFavorites: (input: {
    url: string;
    tracks?: Song[];
  }) => Promise<{ removed: number; error: string | null }>;
  playFavorites: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function createReader(uid: string, order: LibraryOrder) {
  let ranking: Song[] | null = null;
  return async (offset: number, signal: AbortSignal) => {
    if (order !== "most" && order !== "least") return favoritePage(uid, order, offset, signal);
    if (!ranking || !offset) {
      const result = await rankedFavorites(uid, order, signal);
      signal.throwIfAborted();
      ranking = result;
    }
    return { rows: ranking.slice(offset, offset + PAGE_SIZE), total: ranking.length };
  };
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn, user, isBotOnline } = useAuthCore();
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const { playSong, addToQueue } = useQueueActions();
  const uid = isLoggedIn ? user?.id ?? "" : "";
  const { toast } = useToast();
  const [order, setOrder] = useLocalStorage<LibraryOrder>(STORAGE_KEYS.libraryOrder, "recent", orderSchema);
  const [revision, setRevision] = useState(0);
  const read = useMemo(() => createReader(uid, order), [uid, order]);
  const { items: favorites, page, reload } = useLibraryPages(uid && uid + order, read);
  const isLoadingFavorites = page.pending && !favorites.length;
  const [index, setIndex] = useState<{ uid: string; keys: Set<string> }>();
  const refresh = useCallback(() => {
    setRevision(n => n + 1);
    void reload();
  }, [reload]);
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    favoriteKeys(uid, controller.signal).then(rows => {
      if (!controller.signal.aborted) setIndex({ uid, keys: new Set(rows.flatMap(row => [row.id, row.url])) });
    }).catch(() => {
      if (!controller.signal.aborted) toast("No se pudo consultar el índice de favoritos.", "error");
    });
    return () => controller.abort();
  }, [uid, revision, toast]);
  const visible = useMemo(() => new Set(favorites.flatMap(f => [f.id, f.url])), [favorites]);
  const isFavorite = useCallback((key: string) =>
    visible.has(key) || (index?.uid === uid && index.keys.has(key)), [visible, index, uid]);

  const toggleFavorite = useCallback(
    async (song: Song) => {
      if (!isLoggedIn || !user) return;
      const uid = user.id;
      try {
        if (isFavorite(song.id) || isFavorite(song.url)) await deleteFavorite(uid, song);
        else await insertFavorite(uid, song);
        refresh();
      } catch (err) {
        logger.error("Error al actualizar favoritos:", err);
        toast("No se pudo actualizar el favorito.", "error");
      }
    }, [isLoggedIn, user, isFavorite, refresh, toast]
  );

  const [playingAll, setPlayingAll] = useState(false);
  const playFavorites = useCallback(async () => {
    if (!uid || !favorites.length || isPlayerBusy || !isBotOnline || playingAll) return;
    setPlayingAll(true);
    try {
      const signal = new AbortController().signal;
      const [first, ...rest] = page.more ? await readAll(offset => read(offset, signal)) : favorites;
      if (!first) return;
      await playSong(first);
      for (const song of rest) await addToQueue(song);
    } catch {
      toast("No se pudieron reproducir todos los favoritos.", "error");
    } finally {
      setPlayingAll(false);
    }
  }, [uid, favorites, isPlayerBusy, isBotOnline, playingAll, playSong, addToQueue, read, page.more, toast]);

  const { importPlaylistToFavorites, removePlaylistFromFavorites } = usePlaylistFavorites(isFavorite, refresh);

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites, page, order, setOrder, playingAll,
      isLoadingFavorites,
      isFavorite,
      toggleFavorite,
      importPlaylistToFavorites,
      removePlaylistFromFavorites,
      playFavorites,
    }),
    [
      favorites, page, order, setOrder, playingAll,
      isLoadingFavorites,
      isFavorite,
      toggleFavorite,
      importPlaylistToFavorites,
      removePlaylistFromFavorites,
      playFavorites,
    ]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within a FavoritesProvider");
  return ctx;
}
