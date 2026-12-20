"use client";

import { useSaved } from "@/context/saved-library-context";
import type { Personal } from "@/lib/playlist-studio";

export function usePersonal() {
  const { bookmarks, write, loading, error, retry } = useSaved();
  const lists = bookmarks.flatMap(b => b.kind === "playlist" && b.value.url.startsWith("ignite:") ? [b.value] : []);
  const save = (list: Personal, previous?: Personal) => write({
    kind: "playlist", value: { ...list, revision: crypto.randomUUID() },
  }, false, previous ? previous.revision ?? null : undefined);
  const remove = (list: Personal) => write({ kind: "playlist", value: list }, true, list.revision ?? null);
  return { lists, save, remove, loading, error, retry };
}
