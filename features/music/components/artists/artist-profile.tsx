"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import { Button } from "@/components/ui/button";
import { SONG_GRID } from "@/components/ui/grids";
import { discoveryApi } from "@/lib/music-discovery";
import type { usePlaylists } from "@/hooks/use-playlists";
import { useArtistProfile } from "../../hooks/use-artist-profile";
import { usePagedSearch } from "../../hooks/use-paged-search";
import {
  sectionTitle, type Artist, type ArtistAction, type Collection, type Release, type CreditedSong,
} from "../../lib/artist-catalog";
import { SongCard } from "../song-card";
import { SearchFooter } from "../music-view/search-footer";
import type { Navigate } from "./catalog-navigation";
import { Presenting } from "./presenting";

interface Props {
  artist: Artist;
  open: Navigate;
  onArtist: ArtistAction;
}

function Releases({ items, open }: { items: Release[]; open: Navigate }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map(release => (
        <button type="button" key={release.albumId} onClick={() => open({ type: "album", release })}
          aria-label={`Abrir ${release.title}${release.year ? ", " + release.year : ""}`}
          className="group min-w-0 cursor-pointer rounded-lg text-left focus-visible:outline-accent">
          <CoverImage className="mb-2 aspect-square w-full rounded-lg" src={release.cover} alt={release.title}
            imgClassName="group-hover:brightness-110" />
          <span className="block truncate text-sm font-semibold text-fg group-hover:text-accent">{release.title}</span>
          <span className="block truncate text-xs text-fg-2">
            {[release.year, release.artists.map(credit => credit.name).join(", ")].filter(Boolean).join(" · ")}
          </span>
        </button>
      ))}
    </div>
  );
}

function Hero({ artist, description }: { artist: Artist; description?: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <header className="space-y-3">
      <div className="relative isolate flex min-h-48 items-end overflow-hidden rounded-2xl bg-neutral-900 p-5 sm:min-h-64 sm:p-8">
        {artist.image && (
          <div className="absolute inset-0 -z-20">
            <CoverImage src={artist.image} alt={artist.name} className="size-full" imgClassName="object-[center_32%]" sizes="100vw" />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <div className="min-w-0 text-white">
          <h2 className="text-4xl font-bold tracking-tight [overflow-wrap:anywhere] sm:text-6xl">{artist.name}</h2>
          {artist.subtitle && <p className="mt-2 text-sm font-medium text-white/90">{artist.subtitle}</p>}
        </div>
      </div>
      {description && (
        <div className="max-w-3xl text-sm leading-relaxed text-fg-2">
          <p className={expanded || description.length <= 80 ? "whitespace-pre-line" : "line-clamp-2"}>{description}</p>
          {description.length > 80 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="cursor-pointer font-semibold text-accent hover:underline">{expanded ? "Leer menos" : "Leer más"}</button>}
        </div>
      )}
    </header>
  );
}

export function ArtistProfile({ artist, open, onArtist, playlists }: Props & { playlists: ReturnType<typeof usePlaylists> }) {
  const { profile, error, retry } = useArtistProfile(artist.artistId);
  const heading = (kind: Collection) => (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-lg font-semibold text-fg">{sectionTitle[kind]}</h3>
      {profile?.[kind]?.canExpand && (
        <button type="button" onClick={() => open({ type: "collection", artist, kind })}
          className="flex shrink-0 cursor-pointer items-center text-xs font-semibold text-accent hover:underline">
          {kind === "songs" ? "Ver todas" : "Ver todos"} <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
  const { songs, presenting } = profile ?? {};
  return (
    <div className="space-y-7">
      <Hero artist={profile?.artist ?? artist} description={profile?.description} />
      {error && <div role="status" className="flex items-center gap-3 text-sm text-fg-2">
        {error === "profile" ? "No se pudo abrir el perfil." : "No se pudo consultar Presenting."}
        <Button onClick={retry}>Reintentar</Button>
      </div>}
      {!profile && !error && <p role="status" className="text-sm text-fg-2">Cargando perfil…</p>}
      {profile && !error && profile.presenting === undefined && (
        <p role="status" className="text-xs text-fg-2">Buscando Presenting…</p>
      )}
      <div className={presenting ? "grid items-start gap-5 lg:grid-cols-[minmax(200px,1fr)_4fr]" : ""}>
        {presenting && <div className="max-w-xs"><Presenting item={presenting} playlists={playlists} /></div>}
        {songs && <section className="min-w-0 space-y-3" aria-label="Canciones más escuchadas">
          {heading("songs")}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {songs.results.map(song => <SongCard key={song.id} song={song} onArtist={onArtist} />)}
          </div>
        </section>}
      </div>
      {(["albums", "singles"] as const).map(kind => profile?.[kind] && (
        <section key={kind} className="space-y-3" aria-label={sectionTitle[kind]}>
          {heading(kind)}
          <Releases items={profile[kind].results} open={open} />
        </section>
      ))}
      {profile && !songs && !profile.albums && !profile.singles && presenting === null && (
        <p className="text-sm text-fg-2">Este perfil aún no tiene música disponible.</p>
      )}
    </div>
  );
}

const loaders = {
  albums: (id: string, options: Parameters<typeof discoveryApi.albums>[2]) => discoveryApi.albums(id, "album", options),
  singles: (id: string, options: Parameters<typeof discoveryApi.albums>[2]) => discoveryApi.albums(id, "single_ep", options),
  songs: discoveryApi.songs,
};

export function ArtistCollection({ artist, kind, open, onArtist, hidden }: Props & { kind: Collection; hidden: boolean }) {
  const { results, progress } = usePagedSearch<Release | CreditedSong>(artist.artistId, true, loaders[kind], true);
  return (
    <section className="space-y-4">
      <header>
        <p className="text-sm text-fg-2">{artist.name}</p>
        <h2 className="text-2xl font-bold text-fg">{sectionTitle[kind]}</h2>
      </header>
      {progress.initial && <p role="status" className="text-sm text-fg-2">Cargando…</p>}
      {!progress.pending && !progress.error && !progress.hasMore && results.length === 0 && (
        <p className="text-sm text-fg-2">No hay resultados disponibles.</p>
      )}
      {kind === "songs" ? (
        <div className={SONG_GRID}>
          {results.map(song => "id" in song && <SongCard key={song.id} song={song} onArtist={onArtist} />)}
        </div>
      ) : <Releases items={results.filter(item => "albumId" in item)} open={open} />}
      <SearchFooter progress={progress} paused={hidden} count={results.length} />
    </section>
  );
}
