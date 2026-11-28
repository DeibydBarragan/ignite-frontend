"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "...", total];
  }
  if (current >= total - 3) {
    return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: PaginationProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-line">
      <div className="text-xs font-mono tabular-nums text-fg-3">
        Mostrando{" "}
        <span className="font-medium text-fg-2">
          {(currentPage - 1) * itemsPerPage + 1}
        </span>
        –
        <span className="font-medium text-fg-2">
          {Math.min(currentPage * itemsPerPage, totalItems)}
        </span>{" "}
        de{" "}
        <span className="font-medium text-fg-2">
          {totalItems}
        </span>{" "}
        canciones
      </div>

      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {/* Botón Anterior */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="glass-btn px-2.5 py-1.5 text-xs flex items-center gap-1 text-fg-2 disabled:opacity-40 disabled:cursor-not-allowed hover:text-accent transition-colors cursor-pointer"
          aria-label="Página anterior"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          <span className="hidden sm:inline">Anterior</span>
        </button>

        {/* Números de página */}
        <div className="flex items-center gap-1">
          {getPageNumbers(currentPage, totalPages).map((p, idx) =>
            p === "..." ? (
              <span
                key={`dots-${idx}`}
                className="px-2 py-1 text-xs text-fg-3 select-none"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-medium flex items-center justify-center transition-colors cursor-pointer ${
                  currentPage === p
                    ? "bg-accent text-accent-ink"
                    : "glass-btn text-fg-2 hover:text-accent"
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        {/* Botón Siguiente */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="glass-btn px-2.5 py-1.5 text-xs flex items-center gap-1 text-fg-2 disabled:opacity-40 disabled:cursor-not-allowed hover:text-accent transition-colors cursor-pointer"
          aria-label="Página siguiente"
        >
          <span className="hidden sm:inline">Siguiente</span>
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
