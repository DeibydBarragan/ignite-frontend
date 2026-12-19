"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSaved } from "@/context/saved-library-context";
import type { Bookmark } from "@/lib/saved-library";

export function BookmarkButton({ item, small }: { item: Bookmark; small?: boolean }) {
  const { saved, toggle, loading } = useSaved();
  const [busy, setBusy] = useState(false);
  const active = saved(item);
  const noun = item.kind === "artist" ? "artista" : item.kind === "album" ? "álbum" : "playlist";
  const title = active ? "Quitar " + noun + " de favoritos" : "Guardar " + noun + " en favoritos";
  return (
    <Button size="sm" variant="glass" isIconOnly={small} title={title} aria-label={title}
      aria-pressed={active} isDisabled={busy || loading}
      className={small ? "shrink-0" : item.kind === "artist" ? "mt-3 bg-black/60 text-white" : ""}
      onPress={async () => {
        setBusy(true);
        try { await toggle(item); } finally { setBusy(false); }
      }}>
      <Star size={15} className={active ? "fill-accent text-accent" : ""} />
      {!small && (active ? "En favoritos" : "Guardar")}
    </Button>
  );
}
