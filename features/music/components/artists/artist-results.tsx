"use client";

import { ArrowUpRight, Users } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import { discoveryApi } from "@/lib/music-discovery";
import { usePagedSearch } from "../../hooks/use-paged-search";
import { featuredArtist, type Artist } from "../../lib/artist-catalog";
import { ARTIST_GRID, ArtistRowsSkeleton } from "./artist-skeletons";
import { SearchFooter } from "../music-view/search-footer";

const summary = (q: string, options: { signal: AbortSignal }) =>
  discoveryApi.artists(q, { signal: options.signal, limit: 5 });

interface Props {
  query: string;
  compact: boolean;
  hidden: boolean;
  onOpen: (artist: Artist) => void;
  onShowAll: () => void;
}

export function ArtistResults({ query, compact, hidden, onOpen, onShowAll }: Props) {
  const { results, progress } = usePagedSearch<Artist>(query, true, compact ? summary : discoveryApi.artists, false, true);
  const match = featuredArtist(query, results);
  if (compact && !progress.initial && (!results.length || progress.error)) return null;
  const rows = compact ? (match ? [match] : []) : results;

  return (
    <section aria-label="Artistas" className="space-y-3" aria-busy={progress.pending}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-fg">Artistas</h2>
        {compact && match && (
          <button type="button" className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-accent hover:underline"
            onClick={onShowAll}>Ver artistas <ArrowUpRight size={15} /></button>
        )}
      </div>
      {progress.pending && !results.length && <ArtistRowsSkeleton compact={compact} />}
      {compact && !match && !progress.pending && (
        <button type="button" onClick={onShowAll}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-raised p-3 text-left text-sm text-fg">
          <Users size={20} /> Ver artistas para “{query}”
        </button>
      )}
      {rows.length > 0 && (
        <div className={compact ? "" : ARTIST_GRID}>
          {rows.map(artist => (
            <button type="button" key={artist.artistId} onClick={() => onOpen(artist)}
              aria-label={`Ver perfil de ${artist.name}${artist.subtitle ? ", " + artist.subtitle : ""}`}
              className="group flex w-full min-w-0 cursor-pointer items-center gap-4 rounded-xl border border-line bg-raised/30 p-3 text-left transition-colors hover:border-accent/40 hover:bg-raised focus-visible:outline-accent">
              <CoverImage src={artist.image} alt={artist.name} sizes="80px"
                className={`shrink-0 rounded-full ${compact ? "size-18" : "size-14"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-semibold text-fg group-hover:text-accent ${compact ? "text-xl" : "text-sm"}`}>{artist.name}</span>
                <span className="block truncate text-xs text-fg-2">{artist.subtitle || "Artista"}</span>
              </span>
              <ArrowUpRight className="shrink-0 text-fg-3 group-hover:text-accent" size={18} />
            </button>
          ))}
        </div>
      )}
      {!compact && (
        <>
          {progress.pending && results.length > 0 && <ArtistRowsSkeleton more />}
          {!progress.pending && !progress.error && !progress.hasMore && !results.length && (
            <p role="status" className="text-sm text-fg-2">Sin artistas para “{query}”. Prueba con otro nombre.</p>
          )}
          <SearchFooter progress={progress} paused={hidden} count={results.length} />
        </>
      )}
    </section>
  );
}
