import { useEffect, useRef } from "react";
import type { LibraryPage } from "@/hooks/use-library-pages";
import { ArrowDown, RotateCw } from "lucide-react";

export function LibraryMore({ page, count, label, paused }: {
  page: LibraryPage; count: number; label: string; paused?: boolean;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const { pending, more, error, total, next } = page;
  useEffect(() => {
    const target = marker.current;
    if (!target || paused || !more || pending || error) return;
    let fired = false;
    const check = () => {
      if (fired || !target.isConnected) return;
      const { top, bottom } = target.getBoundingClientRect();
      if (top > window.innerHeight + 240 || bottom < 0) return;
      fired = true;
      void next();
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(check, {
      rootMargin: "240px 0px",
    }) : null;
    observer?.observe(target);
    const frame = requestAnimationFrame(check);
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      fired = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", check);
    };
  }, [more, pending, error, next, paused]);
  if (!more && !pending && !error && !count) return null;
  return (
    <div ref={marker} className="flex flex-wrap items-center justify-center gap-3 py-4 text-xs text-fg-2">
      <span role="status">{error ? "No se pudo cargar la biblioteca." : pending ? "Cargando…" : `${count} de ${total} ${label}`}</span>
      {(more || error) && !pending && (
        <button className="glass-btn inline-flex items-center gap-2 px-3 py-2" onClick={next} type="button">
          {error ? <RotateCw size={14}/> : <ArrowDown size={14}/>}
          {error ? "Reintentar" : "Cargar más"}
        </button>
      )}
    </div>
  );
}
