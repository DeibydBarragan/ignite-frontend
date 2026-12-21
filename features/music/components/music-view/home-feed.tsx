"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { igniteApi } from "@/lib/ignite-api";
import type { Song } from "@/types/domain";
import { SongCard, SongCardSkeleton } from "../song-card";
import { SONG_GRID } from "@/components/ui/grids";

export function HomeSkeleton({ rows = false }: { rows?: boolean }) {
  return (
    <div aria-label="Cargando sección" aria-busy="true" className={rows ? "grid gap-2 md:grid-cols-2" : SONG_GRID}>
      {Array.from({ length: 6 }, (_, i) => rows ?
        <Skeleton className="h-14" key={i}/> : <SongCardSkeleton key={i}/>)}
    </div>
  );
}

export function HomeSongs({ songs, onArtist, rows }: { songs: Song[]; onArtist?: (name: string) => void; rows?: boolean }) {
  return (
    <div className={rows ? "grid gap-x-5 gap-y-1 xl:grid-cols-2" : SONG_GRID}>
      {songs.slice(0, 6).map((song, i) => (
        <SongCard key={song.url || song.id} song={song} row={rows ? i + 1 : undefined}
          onArtist={onArtist && (artist => onArtist(artist.name))} />
      ))}
    </div>
  );
}

export function HomeFeed({ guild, radio, onArtist }: {
  guild: string; radio: boolean; onArtist?: (name: string) => void;
}) {
  const [feed, set] = useState<Song[] | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    const request = radio ? igniteApi.getRecommendations(guild) : igniteApi.getTopSongs(guild, "week", 6);
    request.then(response => {
      if (!current) return;
      if (!response.success) set(null);
      else if ("source" in response && response.source !== "radio") set([]);
      else set(response.songs);
    }).catch(() => { if (current) set(null); });
    return () => { current = false; };
  }, [guild, radio, attempt]);
  if (feed === undefined) return <HomeSkeleton rows={!radio} />;
  if (!feed) return <Button onPress={() => { set(undefined); retry(n => n + 1); }}>Reintentar carga</Button>;
  if (!feed.length) return <p className="text-sm text-fg-2">{radio ? "No hay sugerencias para esta canción." :
    "Aún no hay reproducciones en este servidor durante los últimos siete días."}</p>;
  return <HomeSongs songs={feed} rows={!radio} onArtist={onArtist} />;
}
