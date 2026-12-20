"use client";

import type { SoundCategory } from "@/types/domain";
import { GlassSelect } from "@/components/ui/glass-select";
import { Button } from "@/components/ui/button";
import { Plus, Search, Clock, X, LogIn } from "lucide-react";

export type SoundScope = "all" | "mine" | "public" | "favorites" | "recent";
export type SoundSort = "recent" | "popular" | "alpha";

export interface SoundboardToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: "all" | SoundCategory;
  onCategoryChange: (category: "all" | SoundCategory) => void;
  scope: SoundScope;
  onScopeChange: (scope: SoundScope) => void;
  sortBy: SoundSort;
  onSortChange: (sort: SoundSort) => void;
  onCues: () => void;
  counts: { favorites: number; recent: number; all: number; mine: number; public: number };
  onAddSound: () => void;
}

const CATEGORIES: { id: "all" | SoundCategory; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "memes", label: "Memes" },
  { id: "gaming", label: "Gaming" },
  { id: "reactions", label: "Reacciones" },
  { id: "sfx", label: "Efectos" },
  { id: "anime", label: "Anime" },
];

const SORT_OPTIONS = [
  { value: "recent", label: "Más recientes", icon: <Clock size={14} strokeWidth={1.5} className="text-fg-3" /> },
  { value: "popular", label: "Más usados", icon: <Clock size={14} strokeWidth={1.5} className="text-fg-3" /> },
  { value: "alpha", label: "A - Z", icon: <Clock size={14} strokeWidth={1.5} className="text-fg-3" /> },
];

const SCOPES: { id: SoundScope; label: string; count: (c: SoundboardToolbarProps["counts"]) => number }[] = [
  { id: "all", label: "Todos", count: (c) => c.all },
  { id: "favorites", label: "Favoritos", count: (c) => c.favorites },
  { id: "recent", label: "Recientes", count: (c) => c.recent },
  { id: "mine", label: "Propios", count: (c) => c.mine },
  { id: "public", label: "De todos", count: (c) => c.public },
];

/**
 * Dos filas: acciones (título, búsqueda, orden y añadir) y filtros (alcance y categorías).
 * Filtrar es la acción principal de un soundboard, por eso los filtros no se esconden.
 */
export function SoundboardToolbar({
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  scope,
  onScopeChange,
  sortBy,
  onSortChange,
  counts,
  onCues,
  onAddSound,
}: SoundboardToolbarProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2
          className="mr-auto text-base font-medium text-fg"
          title="Haz clic sobre cualquier pad para emitir el efecto al canal de voz"
        >
          Soundboard
        </h2>

        <div className="order-last flex w-full items-center gap-2 md:order-none md:w-auto">
          <div className="relative flex-1 md:w-56 md:flex-none">
            <Search size={14} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
            <input
              type="text"
              placeholder="Buscar sonido"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onSearchChange("");
              }}
              className="glass-input h-9 w-full py-1.5 pl-8 pr-7 text-xs text-fg placeholder:text-fg-3"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                title="Borrar búsqueda (Esc)"
                aria-label="Borrar búsqueda"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-fg-3 transition-colors hover:bg-raised hover:text-fg"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            )}
          </div>

          <div className="w-36 shrink-0" title="Ordenar audios">
            <GlassSelect
              value={sortBy}
              onChange={(val) => onSortChange(val as SoundSort)}
              options={SORT_OPTIONS}
              size="sm"
              className="h-9 px-2.5 py-1"
            />
          </div>
        </div>

        <Button variant="ghost" className="h-9" onPress={onCues}>
          <LogIn size={15} /> Entrada y salida
        </Button>
        <Button variant="solid" className="h-9" onPress={onAddSound}>
          <Plus size={14} strokeWidth={1.5} />
          <span>Añadir sonido</span>
        </Button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          role="radiogroup"
          aria-label="Mostrar sonidos"
          className="flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-raised p-0.5"
        >
          {SCOPES.map((s) => {
            const selected = scope === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onScopeChange(s.id)}
                className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selected ? "bg-accent text-accent-ink" : "text-fg-2 hover:text-fg"
                }`}
              >
                <span>{s.label}</span>
                <span className={`font-mono text-xs tabular-nums ${selected ? "text-accent-ink" : "text-fg-3"}`}>
                  {s.count(counts)}
                </span>
              </button>
            );
          })}
        </div>

        <span className="h-5 w-px shrink-0 bg-line" aria-hidden="true" />

        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onCategoryChange(cat.id)}
            className={`glass-pill shrink-0 whitespace-nowrap px-3 py-1 text-xs ${
              selectedCategory === cat.id ? "glass-pill-active" : "text-fg-2 hover:text-fg"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>
    </>
  );
}
