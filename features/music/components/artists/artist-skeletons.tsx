import { Skeleton } from "@/components/ui/skeleton";
import { SONG_GRID } from "@/components/ui/grids";
import { SongCardSkeleton } from "../song-card";

export const ARTIST_GRID = "grid gap-2 sm:grid-cols-2 lg:grid-cols-3";
export const RELEASE_GRID = "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";
export const TOP_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5";
export const FEATURE_GRID = "grid items-start gap-5 lg:grid-cols-2";
export const HERO_SIZE = "min-h-48 sm:min-h-64";

export function ArtistRowsSkeleton({ compact = false, more = false }: { compact?: boolean; more?: boolean }) {
  return (
    <div role="status" aria-label="Buscando artistas" className={compact ? "" : ARTIST_GRID}>
      {Array.from({ length: compact ? 1 : more ? 3 : 12 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl border border-line p-3">
          <Skeleton className={`shrink-0 rounded-full! ${compact ? "size-18" : "size-14"}`} />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={compact ? "h-5 w-36" : "h-4"} style={compact ? undefined : { width: `${70 - (i % 3) * 10}%` }} />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PresentingSkeleton() {
  return (
    <div className="min-w-0 space-y-3" role="status" aria-label="Cargando Presenting">
      <Skeleton className="my-1 h-5 w-28" />
      <div className="flex items-center gap-3 rounded-xl bg-raised p-2">
        <Skeleton className="size-14 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
    </div>
  );
}

export function CatalogSkeleton({ songs, preview = false }: { songs: boolean; preview?: boolean }) {
  return (
    <div role="status" aria-label={songs ? "Cargando canciones" : "Cargando lanzamientos"}
      className={songs ? (preview ? TOP_GRID : SONG_GRID) : RELEASE_GRID}>
      {Array.from({ length: preview ? 5 : 10 }, (_, i) => songs ? <SongCardSkeleton key={i} /> : (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function ArtistProfileSkeleton() {
  return (
    <div role="status" aria-label="Cargando perfil" className="space-y-7">
      <div aria-hidden="true" className="space-y-3">
        <div className={`flex flex-col justify-end gap-3 rounded-2xl bg-raised p-5 sm:p-8 ${HERO_SIZE}`}>
          <Skeleton className="h-10 w-3/5 max-w-md sm:h-14" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-4 w-3/4 max-w-2xl" />
        <Skeleton className="h-4 w-1/2 max-w-sm" />
        <Skeleton className="h-11 w-full" />
      </div>
      <div className="min-w-0 space-y-3" aria-hidden="true">
        <Skeleton className="my-1 h-5 w-52" />
        <CatalogSkeleton songs preview />
      </div>
      <div className={FEATURE_GRID} aria-hidden="true">
        <div className="space-y-3"><Skeleton className="h-6 w-48" /><Skeleton className="h-20 w-full" /></div>
        <PresentingSkeleton />
      </div>
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-5 w-28" />
        <CatalogSkeleton songs={false} preview />
      </div>
    </div>
  );
}
