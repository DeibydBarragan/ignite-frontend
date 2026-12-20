"use client";

import { useCallback, useRef, useState } from "react";
import { useSaved } from "@/context/saved-library-context";
import { externalPlaylist, personalList, songKey, uniqueTracks } from "@/lib/playlist-studio";
import { usePersonal } from "@/features/music/hooks/use-personal";
import { playlistKey } from "@/lib/saved-library";
import { useLegacyPlaylists } from "./use-fav-playlists";
import { useLibraryPages } from "./use-library-pages";
import { useAuth } from "@/context/auth-context";
import { igniteApi } from "@/lib/ignite-api";
import type { UserPlaylist } from "@/types/domain";
import {
  createUserPlaylist,
  fetchUserPlaylists,
  updatePlaylistSnapshot,
  renameUserPlaylist,
  deleteUserPlaylist,
} from "@/lib/playlists-service";
import { logger } from "@/lib/logger";
import { useToast } from "@/components/ui/toast";
import type { PlaylistLiveState } from "@/types/music";

export function usePlaylists() {
  const { user, selectedGuildId, isBotOnline } = useAuth();
  const { toast } = useToast();
  const { prefs, setPrefs, loading, saved } = useSaved();

  const { save, lists } = usePersonal();
  const [sync, setSync] = useState(false);
  const uid = user?.id ?? "";
  const read = useCallback((offset: number, signal: AbortSignal) =>
    fetchUserPlaylists(uid, offset, signal), [uid]);
  const { items: playlists, update: setPlaylists, page } = useLibraryPages(uid, read);
  useLegacyPlaylists(uid, playlists);
  const isLoading = page.pending && !playlists.length;
  const [importUrl, setImportUrl] = useState("");
  const [importName, setImportName] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  const [selected, setSelected] = useState<UserPlaylist | null>(null);
  const [live, setLive] = useState<PlaylistLiveState | null>(null);
  const liveForRef = useRef<string | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    toast(message, type);
  };

  const saveLink = async () => {
    if (!uid || isImporting) return;
    const url = externalPlaylist(importUrl);
    if (!url) return showFeedback("error", "Usa un enlace de playlist de Spotify o YouTube.");
    if (playlists.some(p => playlistKey(p.url) === playlistKey(url))) {
      return showFeedback("error", "Ya tienes guardado este enlace.");
    }
    setIsImporting(true);
    try {
      const created = await createUserPlaylist({ url, userId: uid, name: importName.trim() || undefined });
      setPlaylists(previous => [created, ...previous]);
      setImportUrl("");
      setImportName("");
      showFeedback("success", "Enlace guardado para el comando de playlists de Discord.");
    } catch {
      showFeedback("error", "El enlace ya existe o no se pudo guardar.");
    } finally { setIsImporting(false); }
  };

  const handleImport = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const url = externalPlaylist(importUrl);
    if (isImporting) return;
    if (!url) return showFeedback("error", "Usa un enlace de playlist de Spotify o YouTube.");
    if (!isBotOnline || !selectedGuildId) return showFeedback("error", "Conecta el bot para importar las canciones.");
    if (sync && lists.some(p => p.sync?.url === url)) return showFeedback("error", "Ya sincronizas esta playlist.");
    setIsImporting(true);
    try {
      const result = await igniteApi.resolvePlaylist(selectedGuildId, url);
      if (!result.success || !result.tracks?.length || result.kind === "track")
        throw new Error("No se pudo leer la playlist.");
      const tracks = uniqueTracks(result.tracks);
      const name = importName.trim() || result.name?.trim().slice(0, 100) || "Mi playlist";
      const list = personalList(name, tracks);
      if (sync) list.sync = { url, baseline: tracks.map(songKey), checked: new Date().toISOString() };
      if (await save(list)) {
        setImportUrl("");
        setImportName("");
        toast((result.truncated ? "Importación parcial. " : "") + tracks.length + " canciones guardadas.", result.truncated ? "info" : "success");
      }
    } catch {
      showFeedback("error", "No se pudo importar. Comprueba que la playlist sea pública.");
    } finally { setIsImporting(false); }
  };

  const handleDelete = async (id: string, name?: string) => {
    const previous = playlists;
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    if (selected?.id === id) {
      setSelected(null);
      setLive(null);
    }
    try {
      await deleteUserPlaylist(id);
      if (name) {
        showFeedback("success", `Playlist "${name}" eliminada.`);
      }
    } catch (err) {
      // Revertir optimista si Supabase falla (fin divergencia fantasma).
      setPlaylists(previous);
      logger.error("Error deleting playlist:", err);
      showFeedback("error", "No se pudo eliminar la playlist en Supabase.");
    }
  };

  const handleRename = async (id: string, name: string): Promise<boolean> => {
    try {
      const savedName = await renameUserPlaylist(id, name);
      setPlaylists((prev) => prev.map((p) => (p.id === id ? { ...p, name: savedName } : p)));
      setSelected((prev) => (prev?.id === id ? { ...prev, name: savedName } : prev));
      showFeedback("success", `Playlist renombrada a "${savedName}".`);
      return true;
    } catch {
      showFeedback("error", "No se pudo cambiar el nombre de la playlist.");
      return false;
    }
  };

  // Abrir detalle = sincronizar con el estado ACTUAL de la plataforma
  const openPlaylist = async (pl: UserPlaylist) => {
    setSelected(pl);
    const id = playlistKey(pl.url);
    if (!loading && id.length <= 2048 && prefs.lastPlaylist !== id &&
        (pl.user_id || saved({kind: "playlist", value: pl}))) setPrefs({lastPlaylist: id});
    if (pl.url.startsWith("ignite:")) { liveForRef.current = null; setLive(null); return; }
    if (!isBotOnline || !selectedGuildId) {
      setLive({ playlistId: pl.id, status: "error", tracks: [], truncated: false });
      return;
    }
    if (liveForRef.current === pl.id) return;
    liveForRef.current = pl.id;
    setLive({ playlistId: pl.id, status: "loading", tracks: [], truncated: false });
    try {
      const res = await igniteApi.resolvePlaylist(selectedGuildId, pl.url);
      if (!res.success || !res.tracks || res.tracks.length === 0) throw new Error("resolve failed");
      const cover = res.tracks[0]?.albumArt || pl.cover;
      if (pl.user_id && !res.truncated) await updatePlaylistSnapshot(pl.id, { tracks: res.tracks, cover });
      if (liveForRef.current !== pl.id) return;
      if (res.truncated) {
        setLive({ playlistId: pl.id, status: "ok", tracks: res.tracks, truncated: true });
        return;
      }
      const synced_at = new Date().toISOString();
      setPlaylists((prev) =>
        prev.map((p) => (p.id === pl.id ? { ...p, tracks: res.tracks!, cover, synced_at } : p))
      );
      setSelected((prev) =>
        prev && prev.id === pl.id ? { ...prev, tracks: res.tracks!, cover, synced_at } : prev
      );
      setLive({ playlistId: pl.id, status: "ok", tracks: res.tracks, truncated: false });
    } catch {
      // Fallback: mostrar el último snapshot conocido
      if (liveForRef.current !== pl.id) return;
      setLive({ playlistId: pl.id, status: "error", tracks: [], truncated: false });
    }
  };

  const closeModal = () => {
    setSelected(null);
    setLive(null);
    liveForRef.current = null;
  };

  return {
    playlists, page,
    isLoading,
    importUrl,
    setImportUrl,
    importName,
    setImportName,
    isImporting, sync, setSync,
    handleImport, saveLink,
    handleDelete,
    handleRename,
    selected,
    live,
    openPlaylist,
    closeModal,
  };
}
