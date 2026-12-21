import { Skeleton } from "@/components/ui/skeleton";
import { LayoutGrid, ListMusic, ChevronsDownUp, Play, Star } from "lucide-react";
import { useSongSelection } from "./song-selection";
import { GlassSelect } from "@/components/ui/glass-select";
import { SONG_GRID } from "@/components/ui/grids";
import { useFavorites } from "@/context/favorites-context";
import { useSaved } from "@/context/saved-library-context";
import { useGuildStore } from "@/features/guild/guild-store";
import { usePlayerStore } from "../../stores/player-store";
import { orders, orderSchema } from "@/lib/library-pages";
import type { Song } from "@/types/domain";
import { SongCard, SongCardSkeleton } from "../song-card";
import { LibraryMore } from "./library-more";

const options = Object.entries(orders).map(([value, label]) => ({ value, label }));
const views = [
  { value: "grid", label: "Vista de cuadrícula", Icon: LayoutGrid },
  { value: "list", label: "Vista de lista", Icon: ListMusic },
] as const;
const toggle = "ui-tool grid size-8 place-items-center rounded-lg text-fg-2 hover:text-fg aria-pressed:bg-accent-soft aria-pressed:text-accent";

export function FavoritesLibrary({ onArtist, matches, hidden }: { onArtist?: (artist: string) => void; matches?: Song[]; hidden: boolean }) {
  const { favorites, page, order, setOrder, playingAll, playFavorites } = useFavorites();
  const { prefs: { view, compact }, setPrefs } = useSaved();
  const songs = matches ?? favorites;
  const { toolbar, wrap } = useSongSelection(songs);
  const online = useGuildStore(s => s.isBotOnline);
  const busy = usePlayerStore(s => s.isPlayerBusy);
  const list = view === "list";
  const ranked = order === "most" || order === "least";
  return (
    <section aria-label="Colección de favoritos" className="space-y-3">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2.5 max-sm:mr-auto">
          <div className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
            <Star className="fill-current" size={18} />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-fg">Mis favoritos</h4>
            <p className="text-xs text-fg-2">{page.pending && !favorites.length ? "Cargando…" : page.error && !favorites.length
              ? "Sin datos" : matches ? `${matches.length} de ${page.total} canciones` : `${page.total} ${page.total === 1 ? "canción guardada" : "canciones guardadas"}`}</p>
          </div>
        </div>
        <div className="order-3 flex w-full items-center justify-between gap-2 md:order-2 md:ml-auto md:w-auto">
          <GlassSelect title="Ordenar favoritos" value={order} onChange={v => setOrder(orderSchema.parse(v))}
            options={options} className="min-w-0 flex-1 md:w-60 md:flex-none" size="sm" />
          <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-line p-0.5">
            {views.map(({ value, label, Icon }) => (
              <button type="button" key={value} aria-label={label} aria-pressed={view === value}
                className={toggle} onClick={() => setPrefs({ view: value })}><Icon size={16} /></button>
            ))}
            <span className="mx-0.5 h-4 w-px bg-line" />
            <button type="button" className={toggle} aria-label="Modo compacto"
              aria-pressed={compact} onClick={() => setPrefs({ compact: !compact })}><ChevronsDownUp size={16} /></button>
          </div>
        </div>
        {toolbar}
        {!matches && <button type="button" onClick={playFavorites} disabled={!online || busy || playingAll || !favorites.length}
          title={online ? "Reproducir todos mis favoritos" : "Conecta el bot para reproducir"}
          aria-label="Reproducir todos mis favoritos"
          className="ui-target order-2 flex h-9 items-center gap-2 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-50 md:order-3">
          <Play size={14} className="fill-current" /><span className="hidden sm:inline">{playingAll ? "Encolando…" : "Reproducir todo"}</span>
        </button>}
      </div>
      {ranked && <p className="text-xs text-fg-2">Según las canciones que pediste y se reprodujeron en el historial disponible.</p>}
      <div className={list ? "glass-panel divide-y divide-line overflow-hidden" : compact
        ? "grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8" : SONG_GRID}>
        {songs.map((song, i) => wrap(song, <SongCard song={song} row={list ? i + 1 : undefined}
          compact={compact} onArtist={onArtist ? artist => onArtist(artist.name) : undefined} />))}
        {page.pending && Array.from({ length: 6 }, (_, i) => list
          ? <Skeleton key={i} className="h-12" /> : <SongCardSkeleton key={i} />)}
      </div>
      {(!matches || page.error) && <LibraryMore page={page} count={favorites.length} label="canciones" paused={hidden} />}
    </section>
  );
}
