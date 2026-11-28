import { Skeleton } from "@/components/ui/skeleton";

/**
 * Fallback de carga de la página (Suspense de servidor). Solo dibuja el armazón
 * común a todas las pestañas: la barra única. No pinta una rejilla de contenido,
 * porque la pestaña activa (música / soundboard / tts / voz) no se conoce en el
 * servidor: el skeleton real de la vista la reemplaza un instante después.
 */
export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col relative selection:bg-accent selection:text-accent-ink">
      <header className="glass-bar sticky top-0 z-(--z-bar)">
        <div className="page-container flex flex-wrap items-center gap-x-3 gap-y-2 py-2 md:h-(--bar-h) md:flex-nowrap md:gap-x-4 md:py-0">
          <Skeleton className="order-1 h-6 w-24 rounded-md" />
          <Skeleton className="order-3 h-10 w-full rounded-lg md:order-2 md:w-72" />
          <div className="order-2 flex flex-1 items-center justify-end gap-2 md:order-3">
            <Skeleton className="h-9 w-28 rounded-lg md:w-40" />
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
        </div>
      </header>

      <main className="page-container page-main flex-1" />
    </div>
  );
}
