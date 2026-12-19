import { useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { useLibraryPages } from "@/hooks/use-library-pages";
import { savedHistoryPage } from "@/lib/favorites-service";
import { LibraryMore } from "./library-more";
import { SongCard } from "../song-card";

export function SavedActivity() {
  const { user, selectedGuildId } = useAuth();
  const uid = user?.id ?? "";
  const read = useCallback((offset: number, signal: AbortSignal) =>
    savedHistoryPage(uid, selectedGuildId, offset, signal), [uid, selectedGuildId]);
  const { items, page } = useLibraryPages(uid && uid + selectedGuildId, read);
  return (
    <section className="space-y-3" aria-label="Historial guardado">
      <h3 className="font-semibold">Tu historial guardado</h3>
      <p className="text-xs text-fg-2">
        El top del servidor volverá al reconectar.
        {!page.pending && !page.error && ` Tienes ${page.total} reproducciones registradas por solicitud tuya.`}
      </p>
      <div className="glass-panel divide-y divide-line overflow-hidden">
        {items.map(({ id, song }, i) => <SongCard key={id} row={i+1} song={song} />)}
      </div>
      <LibraryMore count={items.length} page={page} label="reproducciones" />
    </section>
  );
}
