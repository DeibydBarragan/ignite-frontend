"use client";

import { useState } from "react";
import { ListMusic, Plus } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useSaved } from "@/context/saved-library-context";
import { appendTracks, type Bookmark } from "@/lib/saved-library";
import type { Song } from "@/types/domain";

type Playlist = Extract<Bookmark, { kind: "playlist" }>["value"];

export function AddToPlaylist({ songs, close }: { songs: Song[]; close: (saved: boolean) => void }) {
  const { bookmarks, write, loading, error, retry } = useSaved();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const lists = bookmarks.flatMap(b => b.kind === "playlist" && b.value.url.startsWith("ignite:") ? [b.value] : []);
  const submit = async (previous?: Playlist) => {
    if (busy || (!previous && !name.trim())) return;
    const tracks = appendTracks(previous?.tracks ?? [], songs);
    const count = tracks.length - (previous?.tracks.length ?? 0);
    if (!count) return toast("Estas canciones ya están en la playlist.", "info");
    const id = previous?.id ?? crypto.randomUUID();
    setBusy(true);
    try {
      const ok = await write({ kind: "playlist", value: {
        id, url: "ignite:" + id, source: tracks[0].source, cover: tracks[0].albumArt,
        name: previous?.name ?? name.trim(), tracks, trackCount: tracks.length,
      } });
      if (ok) {
        toast(count === 1 ? "Canción añadida." : count + " canciones añadidas.", "success");
        close(true);
      }
    } finally { setBusy(false); }
  };
  return (
    <GlassModal isOpen onClose={() => !busy && close(false)} maxWidth="md" title="Añadir a playlist"
      subtitle="Tus listas personales están en Mis favoritos, en Playlists. Las de YouTube y Spotify son de solo lectura.">
      <div className="space-y-3">
        <form className="flex gap-2" onSubmit={event => { event.preventDefault(); void submit(); }}>
          <input value={name} onChange={event => setName(event.target.value)} maxLength={100} required
            aria-label="Nombre de la nueva playlist" placeholder="Nueva playlist" className="min-w-0 flex-1 rounded-xl border border-line bg-raised px-3 text-sm text-fg" />
          <Button type="submit" variant="solid" isDisabled={loading || busy || !name.trim()}><Plus size={15} /> Crear</Button>
        </form>
        {error && <Button onPress={retry}>Reintentar carga</Button>}
        {lists.map(pl => (
          <button type="button" className="flex w-full items-center gap-3 rounded-xl p-2 text-sm text-fg hover:bg-raised"
            key={pl.id} disabled={busy} onClick={() => submit(pl)}>
            <ListMusic size={16} /><span className="truncate">{pl.name}</span>
            <span className="ml-auto text-xs text-fg-2">{pl.tracks.length}</span>
          </button>
        ))}
      </div>
    </GlassModal>
  );
}
