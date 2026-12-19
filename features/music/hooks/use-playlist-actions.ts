"use client";

import { useState } from "react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useSaved } from "@/context/saved-library-context";
import { useUrlImport } from "@/hooks/use-url-import";
import { playlistBookmark } from "@/lib/saved-library";
import { useToast } from "@/components/ui/toast";
import type { UserPlaylist } from "@/types/domain";

export function usePlaylistActions(onDeletePlaylist?: (id: string, name?: string) => Promise<void>) {
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const { saved, toggle } = useSaved();
  const importUrlSong = useUrlImport();
  const { toast } = useToast();

  const isPlaylistFav = (pl: UserPlaylist) => saved(playlistBookmark(pl));

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [queueingId, setQueueingId] = useState<string | null>(null);
  const [playNextId, setPlayNextId] = useState<string | null>(null);
  const [importingFavId, setImportingFavId] = useState<string | null>(null);
  const [playlistToDelete, setPlaylistToDelete] = useState<UserPlaylist | null>(null);
  const [favConfirmPlaylist, setFavConfirmPlaylist] = useState<UserPlaylist | null>(null);

  const handlePlayPlaylist = async (pl: UserPlaylist) => {
    if (isPlayerBusy || playingId !== null) return;
    setPlayingId(pl.id);
    try {
      const res = await importUrlSong(pl.url, { skip: true });
      toast(res.success ? `Reproduciendo "${pl.name}".` : res.message, res.success ? "success" : "error");
    } finally {
      setPlayingId(null);
    }
  };

  const handlePlayNextPlaylist = async (pl: UserPlaylist) => {
    if (playingId !== null || playNextId === pl.id) return;
    setPlayNextId(pl.id);
    try {
      const res = await importUrlSong(pl.url, { next: true });
      toast(res.success ? `"${pl.name}" se reproducirá a continuación.` : res.message, res.success ? "success" : "error");
    } finally {
      setPlayNextId(null);
    }
  };

  const handleQueuePlaylist = async (pl: UserPlaylist) => {
    if (playingId !== null || queueingId === pl.id) return;
    setQueueingId(pl.id);
    try {
      const res = await importUrlSong(pl.url);
      toast(res.success ? `"${pl.name}" añadida a la cola.` : res.message, res.success ? "success" : "error");
    } finally {
      setQueueingId(null);
    }
  };

  const handleFavConfirm = async () => {
    const target = favConfirmPlaylist;
    if (!target || importingFavId) return;
    setFavConfirmPlaylist(null);
    setImportingFavId(target.id);
    try {
      if (await toggle(playlistBookmark(target))) {
        toast(isPlaylistFav(target) ? "Playlist quitada de favoritos." : "Playlist guardada en favoritos.", "success");
      }
    } finally {
      setImportingFavId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    const target = playlistToDelete;
    if (!target) return;
    setPlaylistToDelete(null);
    if (onDeletePlaylist) {
      await onDeletePlaylist(target.id, target.name);
    }
  };

  return {
    isPlayerBusy,
    playingId,
    queueingId,
    playNextId,
    importingFavId,
    playlistToDelete,
    favConfirmPlaylist,
    setPlaylistToDelete,
    setFavConfirmPlaylist,
    isPlaylistFav,
    handlePlayPlaylist,
    handlePlayNextPlaylist,
    handleQueuePlaylist,
    handleFavConfirm,
    handleDeleteConfirm,
  };
}
