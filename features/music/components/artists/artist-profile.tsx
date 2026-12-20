"use client";

import { useQueueActions } from "@/hooks/use-queue-actions";
import { useGuildStore } from "@/features/guild/guild-store";
import { Connections, Discography, NewReleases, recentReleases } from "./artist-discovery";
import { BookmarkButton } from "../bookmark-button";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import { Button } from "@/components/ui/button";
import { SONG_GRID } from "@/components/ui/grids";
import { catalogLoaders } from "../../hooks/use-artist-search";
import { ArtistSearch, ArtistMatches } from "./artist-search";
import { ArtistProfileSkeleton, CatalogSkeleton, PresentingSkeleton, FEATURE_GRID, TOP_GRID, HERO_SIZE } from "./artist-skeletons";
import { Releases } from "./releases";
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

function Hero({ artist, description, track }: { artist: Artist; description?: string; track?: CreditedSong }) {
  const { playSong } = useQueueActions();
  const online = useGuildStore(s => s.isBotOnline);
  const [expanded, setExpanded] = useState(false);
  return (
    <header className="space-y-3">
      <div className={`relative isolate flex items-end overflow-hidden rounded-2xl bg-neutral-900 p-5 sm:p-8 ${HERO_SIZE}`}>
        {artist.image && (
          <div className="absolute inset-0 -z-20">
            <CoverImage src={artist.image} alt={artist.name} className="size-full" imgClassName="object-[center_32%]" priority sizes="100vw" />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/25 to-transparent sm:bg-linear-to-r sm:from-black/80 sm:via-black/25 sm:to-transparent" />
        <div className="min-w-0 text-white">
          <h2 className="text-4xl font-bold tracking-tight [overflow-wrap:anywhere] sm:text-6xl">{artist.name}</h2>
          {artist.subtitle && <p className="mt-2 text-sm font-medium text-white/90">{artist.subtitle}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {track && <Button variant="solid" isDisabled={!online} onPress={() => playSong(track).catch(() => { /* La cola informa del error. */ })}>Reproducir</Button>}
            <BookmarkButton item={{ kind: "artist", value: artist }} />
          </div>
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

export function ArtistProfile({ artist, open, onArtist, playlists, hidden }: Props & { hidden: boolean; playlists: ReturnType<typeof usePlaylists> }) {
  const { profile, error, retry } = useArtistProfile(artist.artistId);
  const [query, setQuery] = useState("");
  const [guestsOnly, filterGuests] = useState(false);
  if (!profile && !error) return <ArtistProfileSkeleton />;
  const loadingPlaylist = !!profile && !error && profile.presenting === undefined;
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
  const recent = profile ? recentReleases(profile) : [];
  const collaborations = songs?.results.filter(s => s.artists?.some(a => a.artistId === artist.artistId) &&
    s.artists.some(a => a.artistId !== artist.artistId)) ?? [];
  return (
    <div className="space-y-7">
      <Hero artist={profile?.artist ?? artist} description={profile?.description} track={songs?.results[0]} />
      {profile && <ArtistSearch value={query} onChange={setQuery} name={profile.artist.name} />}
      {error && !query.trim() && <div role="status" className="flex items-center gap-3 text-sm text-fg-2">
        {error === "profile" ? "No se pudo abrir el perfil." : "No se pudo consultar Presenting."}
        <Button onClick={retry}>Reintentar</Button>
      </div>}
      {profile && query.trim() ? (
        <ArtistMatches query={query.trim()} profile={profile} hidden={hidden} open={open} onArtist={onArtist} />
      ) : (
        <div className="space-y-7">
          {songs && <section className="min-w-0 space-y-3" aria-label="Canciones más escuchadas">
              {heading("songs")}
              {!!collaborations.length && <button type="button" aria-pressed={guestsOnly}
                className={guestsOnly ? "rounded-full bg-accent px-3 py-1 text-xs text-accent-ink" : "glass-btn px-3 py-1 text-xs"}
                onClick={() => filterGuests(!guestsOnly)}>Colaboraciones · {collaborations.length}</button>}
              <div className={TOP_GRID}>
                {(guestsOnly ? collaborations : songs.results).map(song => <SongCard key={song.id} song={song} onArtist={onArtist} />)}
              </div>
            </section>}
          {profile && <div className={(presenting || loadingPlaylist) && recent.length ? FEATURE_GRID : ""}>
            <NewReleases recent={recent} profile={profile} open={open} />
            {loadingPlaylist && <PresentingSkeleton />}
            {presenting && <div className="max-w-xs"><Presenting item={presenting} playlists={playlists} /></div>}
          </div>}
          {profile && <Discography profile={profile} open={open}>
          {(["albums", "singles"] as const).map(kind => profile?.[kind] && (
            <section key={kind} className="space-y-3" aria-label={sectionTitle[kind]}>
              {heading(kind)}
              <Releases items={profile[kind].results} open={open} />
            </section>
          ))}
          </Discography>}
          {profile && <Connections profile={profile} open={open} onArtist={onArtist} />}
          {profile && !profile.latest && !profile.appearances?.length && !songs && !profile.albums && !profile.singles && presenting === null && (
            <p className="text-sm text-fg-2">Este perfil aún no tiene música disponible.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function ArtistCollection({ artist, kind, open, onArtist, hidden }: Props & { kind: Collection; hidden: boolean }) {
  const { results, progress } = usePagedSearch<Release | CreditedSong>(artist.artistId, true, catalogLoaders[kind], true);
  return (
    <section className="space-y-4">
      <header>
        <p className="text-sm text-fg-2">{artist.name}</p>
        <h2 className="text-2xl font-bold text-fg">{sectionTitle[kind]}</h2>
      </header>
      {progress.initial && <CatalogSkeleton songs={kind === "songs"} />}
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
