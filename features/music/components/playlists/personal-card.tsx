"use client";

import { ListMusic, RefreshCw, Users, Link2, Lock } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import type { Personal } from "@/lib/playlist-studio";
import type { Song } from "@/types/domain";
import { formatDuration } from "@/lib/formatters";

export function details(tracks: Song[]) {
  const seconds = tracks.reduce((sum, track) => sum + track.duration, 0);
  const time = seconds >= 3600 ? Math.floor(seconds / 3600) + " h " + Math.floor(seconds % 3600 / 60) + " min"
    : formatDuration(seconds);
  return (tracks.length === 1 ? "1 canción" : tracks.length + " canciones") +
    (seconds ? " · " + time : "") + (tracks.some(t => !t.duration) ? " + duración desconocida" : "");
}

export function Mosaic({ tracks, small = false }: {tracks: Song[]; small?: boolean}) {
  const covers = [...new Set(tracks.map(s => s.albumArt).filter(Boolean))];
  return <div className={`grid ${small ? "size-10" : "size-16"} shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-lg bg-accent-soft text-accent`}>
    {covers.length >= 4 ? covers.slice(0, 4).map(src => <CoverImage key={src} src={src} alt="" sizes="36px" className="size-full" />)
      : covers[0] ? <CoverImage src={covers[0]} alt="" sizes="72px" className="col-span-2 row-span-2 size-full" />
      : <ListMusic className="col-span-2 row-span-2 place-self-center" size={26} />}
  </div>;
}

export function PlaylistAccess({list}: {list: Personal}) {
  const Access = list.share?.mode === "link" ? Link2 : list.share ? Users : Lock;
  return <span className="flex items-center gap-1.5 text-xs text-fg-2">
    <Access size={12} />{list.share?.mode === "link" ? "Con enlace" : list.share ? "Servidor" : "Privada"}
    {list.sync && <RefreshCw size={12} aria-label="Sincronizada" className="text-accent" />}
  </span>;
}

export function PersonalCard({list, open}: {list: Personal; open: () => void}) {
  return <button type="button" onClick={open} className="glass-card group flex w-full min-w-0 items-center gap-3 p-3 text-left">
    <Mosaic tracks={list.tracks} />
    <span className="min-w-0 space-y-1">
      <span className="block truncate text-sm font-semibold text-fg group-hover:text-accent">{list.name}</span>
      <span className="block truncate text-xs text-fg-2">{details(list.tracks)}</span>
      <PlaylistAccess list={list} />
    </span>
  </button>;
}
