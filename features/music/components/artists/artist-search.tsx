"use client";

import { SectionHeading } from "../music-view/section-heading";
import { useRef } from "react";
import { Search, X, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SONG_GRID } from "@/components/ui/grids";
import { useArtistSearch } from "../../hooks/use-artist-search";
import { sectionTitle, type ArtistAction, type Profile } from "../../lib/artist-catalog";
import { SongCard } from "../song-card";
import type { Navigate } from "./catalog-navigation";
import { Releases } from "./releases";

type InputProps = { value: string; onChange: (value: string) => void; name: string };

export function ArtistSearch({ value, onChange, name }: InputProps) {
  const input = useRef<HTMLInputElement>(null);
  const reset = () => {
    onChange("");
    input.current?.focus();
  };
  return (
    <div role="search" aria-label={`Catálogo de ${name}`}
      className="glass-input flex h-11 items-center gap-2 pl-3 pr-1 text-fg-2">
      <Search size={18} aria-hidden className="shrink-0" />
      <input ref={input} type="search" autoComplete="off" maxLength={100} value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation();
            reset();
          }
        }}
        aria-label={`Buscar en el catálogo de ${name}`}
        placeholder="Buscar canciones, álbumes y sencillos"
        className="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-2 sm:text-sm [&::-webkit-search-cancel-button]:hidden" />
      {value && <Button variant="ghost" size="icon" aria-label="Limpiar búsqueda del artista" onClick={reset}>
        <X size={17} />
      </Button>}
    </div>
  );
}

interface MatchProps {
  profile: Profile;
  query: string;
  hidden: boolean;
  open: Navigate;
  onArtist: ArtistAction;
}

export function ArtistMatches({ profile, query, hidden, open, onArtist }: MatchProps) {
  const results = useArtistSearch(profile, query, hidden);
  const { count, pending, more, error } = results;
  const empty = !count && !pending && !more && !error;
  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="text-sm text-fg-2">
        {empty ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <SearchX size={28} strokeWidth={1.6} />
            <p className="max-w-full font-semibold text-fg [overflow-wrap:anywhere]">Sin resultados para “{query}”</p>
            <p>Prueba con otro título o con el año de un lanzamiento.</p>
          </div>
        ) : (
          <p>{count ? `${count} ${count === 1 ? "resultado" : "resultados"}` : "Sin coincidencias por ahora"}
            {pending && " · Buscando en el catálogo…"}</p>
        )}
      </div>
      {results.songs.length > 0 && (
        <section aria-label="Canciones" className="space-y-3">
          <SectionHeading title="Canciones" />
          <div className={SONG_GRID}>
            {results.songs.map(song => <SongCard key={song.id} song={song} onArtist={onArtist} />)}
          </div>
        </section>
      )}
      {(["albums", "singles"] as const).map(kind => results[kind].length > 0 && (
        <section key={kind} className="space-y-3" aria-label={sectionTitle[kind]}>
          <SectionHeading title={sectionTitle[kind]} />
          <Releases items={results[kind]} open={open} />
        </section>
      ))}
      {pending && !count && <div aria-hidden="true" className={SONG_GRID}>
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
      </div>}
      {!pending && (more || error) && (
        <div className="space-y-3 text-center text-sm text-fg-2">
          {error && <p role="status">{error === "rate" ? "Espera unos segundos para continuar."
            : "No se pudo consultar todo el catálogo."}</p>}
          <Button size="md" onClick={results.loadMore}>
            {error ? "Reintentar" : "Buscar en más páginas"}
          </Button>
        </div>
      )}
    </div>
  );
}
