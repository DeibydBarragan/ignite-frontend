"use client";

import { useLayoutEffect, useRef } from "react";
import { ArrowDown, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SearchProgress } from "../../hooks/use-paged-search";

interface Props {
  progress: SearchProgress;
  count: number;
  paused: boolean;
  radio?: boolean;
}

export function SearchFooter({ progress, count, paused, radio }: Props) {
  const { pending, initial, automatic, loadMore, hasMore, error } = progress;
  const marker = useRef<HTMLDivElement>(null);
  const lastTop = useRef<number | null>(null);

  useLayoutEffect(() => {
    const target = marker.current;
    if (!target || !automatic || paused || !window.IntersectionObserver) return;
    // La página principal se desplaza en la ventana, incluida la vista móvil.
    // Si el pie sigue visible, otra tanda requiere un desplazamiento nuevo.
    let disposed = false;
    const check = () => {
      if (disposed) return;
      const rect = target.getBoundingClientRect();
      if (rect.top > window.innerHeight + 300 || rect.bottom < 0) return;
      // En la radio una tanda corta puede completar la fila sin aumentar la altura.
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      if (lastTop.current === window.scrollY && !(radio && atEnd)) return;
      lastTop.current = window.scrollY;
      disposed = true;
      loadMore();
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) check();
    }, { rootMargin: "0px 0px 300px 0px" });
    if (!radio || window.scrollY > 0) observer.observe(target);
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("scroll", check);
    };
  }, [automatic, loadMore, paused, radio]);

  if (initial || (!hasMore && !error && !pending && !count)) return null;
  const expired = error === "expired";
  const message = expired ? "La búsqueda caducó."
    : error === "rate" ? "Espera unos segundos antes de volver a intentarlo."
    : error ? "No se pudieron cargar los resultados." : "";
  const action = expired ? "Actualizar búsqueda" : error ? "Reintentar" : "Cargar más";

  return (
    <div ref={marker} className="flex flex-col items-center gap-2 py-4 text-center text-xs text-fg-2 [overflow-anchor:none]">
      <span role="status" aria-atomic="true">
        {pending ? "Cargando resultados…" : message || (
          radio ? (hasMore ? `${count} canciones` : "Fin de las recomendaciones")
            : hasMore ? `${count} resultados cargados` : "Fin de los resultados"
        )}
      </span>
      {(hasMore || error || pending) && (
        <Button
          size="md"
          isLoading={pending}
          onClick={() => {
            lastTop.current = expired ? null : window.scrollY;
            loadMore();
          }}
        >
          {!pending && (error ? <RotateCw size={15} /> : <ArrowDown size={15} />)}
          {action}
        </Button>
      )}
    </div>
  );
}
