import { Skeleton } from "@/components/ui/skeleton";

/** Filas esqueleto con la forma de la lista de temas. */
export function TrackSkeletonRows({ count = 7 }: { count?: number }) {
  return (
    <div className="space-y-1.5" aria-busy="true" aria-label="Cargando lista de temas">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-2.5 p-2">
          <span className="text-xs font-mono tabular-nums text-fg-3 w-6 text-center shrink-0">
            {i + 1}
          </span>
          <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 rounded-md" style={{ width: `${72 - (i % 3) * 12}%` }} />
            <Skeleton className="h-2 rounded-md" style={{ width: `${46 - (i % 2) * 10}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
