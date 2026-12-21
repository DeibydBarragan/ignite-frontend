import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder con la MISMA forma que SongCard: portada cuadrada, título, artista y pie. */
export function SongCardSkeleton() {
  return (
    <article className="song-tile glass-card p-2.5 flex flex-col justify-between" aria-hidden="true">
      <div>
        <Skeleton className="song-cover aspect-square w-full rounded-md mb-2" />
        {/* Reservar también el espacio del menú y de los controles. */}
        <div className="flex min-h-[3.375rem] items-center gap-1.5">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-full rounded-md" />
            <Skeleton className="h-3 w-2/3 rounded-md" />
          </div>
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>
      <div className="mt-2.5 pt-2 border-t border-line flex items-center justify-between gap-1.5">
        <Skeleton className="h-2.5 w-10 rounded-md" />
        <Skeleton className="h-11 sm:h-8 w-20 rounded-lg" />
      </div>
    </article>
  );
}
