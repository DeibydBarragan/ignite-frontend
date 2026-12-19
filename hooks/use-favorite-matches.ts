"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { favoritePage } from "@/lib/favorites-service";
import { mergeRows, readAll } from "@/lib/library-pages";
import type { Song } from "@/types/domain";
import { useToast } from "@/components/ui/toast";

export function useFavoriteMatches(visible: Song[], query: string) {
  const uid = useAuth().user?.id;
  const { toast } = useToast();
  const [result, setResult] = useState<{ key: string; songs: Song[] }>();
  const key = uid + ":" + query;
  useEffect(() => {
    if (!query || !uid || query.length > 100) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => {
      readAll(offset => favoritePage(uid, "recent", offset, signal, query))
        .then(songs => { if (!signal.aborted) setResult({ key, songs }); })
        .catch(() => { if (!signal.aborted) toast("Solo se muestran los favoritos ya cargados.", "error"); });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [uid, query, key, toast, visible]);
  return query && result?.key === key ? mergeRows(visible, result.songs) : visible;
}
