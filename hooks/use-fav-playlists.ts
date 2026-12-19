"use client";

import { useEffect, useRef } from "react";
import { useSaved } from "@/context/saved-library-context";
import { favPlaylistsKey } from "@/lib/storage-keys";
import { playlistBookmark } from "@/lib/saved-library";
import type { UserPlaylist } from "@/types/domain";

// Solo migramos estrellas explícitas, nunca las inferimos de las canciones.
export function useLegacyPlaylists(uid: string, playlists: UserPlaylist[]) {
  const { loading, error, saved, write } = useSaved();
  const attempted = useRef(new Set<string>());
  useEffect(() => {
    if (!uid || loading || error || !playlists.length) return;
    const key = favPlaylistsKey(uid);
    let ids: string[];
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (!Array.isArray(raw)) return;
      ids = raw.filter((id): id is string => typeof id === "string");
    } catch { return; }
    for (const pl of playlists) {
      if (!ids.includes(pl.id) || attempted.current.has(pl.id)) continue;
      attempted.current.add(pl.id);
      const item = playlistBookmark(pl);
      const migrate = async () => {
        if (!saved(item) && !(await write(item))) return;
        try {
          const current: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
          if (Array.isArray(current)) localStorage.setItem(key, JSON.stringify(current.filter(id => id !== pl.id)));
        } catch { /* El marcador remoto ya existe. */ }
      };
      void migrate();
    }
  }, [uid, playlists, loading, error, saved, write]);
}
