"use client";

import type { EmojiGroup } from "@/lib/emoji-data";
import { EMOJI_GROUPS } from "@/lib/emoji-data";
import { Ban, LayoutGrid, Search, X } from "lucide-react";

export interface EmojiPickerPanelProps {
  style: React.CSSProperties;
  value: string;
  search: string;
  onSearchChange: (value: string) => void;
  activeCategory: string;
  onCategoryChange: (id: string) => void;
  filteredGroups: EmojiGroup[];
  custom: string;
  onCustomChange: (value: string) => void;
  onPick: (emoji: string) => void;
  onApplyCustom: () => void;
  onClear: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function EmojiPickerPanel({
  style,
  value,
  search,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  filteredGroups,
  custom,
  onCustomChange,
  onPick,
  onApplyCustom,
  onClear,
  searchInputRef,
}: EmojiPickerPanelProps) {
  return (
    <div
      style={style}
      className="glass-dropdown w-80 max-w-[calc(100vw-20px)] flex flex-col p-2.5 z-(--z-popover) glass-modal-enter gap-2"
    >
      {/* Buscador de emojis */}
      <div className="relative shrink-0">
        <Search size={14} strokeWidth={1.5} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-3" />
        <input
          ref={searchInputRef}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar (ej. risa, pato, trompeta)"
          className="glass-input w-full pl-8 pr-7 py-1.5 text-xs text-fg placeholder:text-fg-3"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Pestañas de categorías rápidas (cuando no hay búsqueda activa) */}
      {!search && (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 text-xs shrink-0 border-b border-line">
          <button
            type="button"
            onClick={() => onCategoryChange("all")}
            className={`glass-pill inline-flex items-center gap-1 px-2 py-0.5 whitespace-nowrap cursor-pointer shrink-0 ${
              activeCategory === "all" ? "glass-pill-active" : "text-fg-2 hover:text-fg"
            }`}
          >
            <LayoutGrid size={14} strokeWidth={1.5} />
            Todos
          </button>
          {EMOJI_GROUPS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`glass-pill px-2 py-0.5 whitespace-nowrap cursor-pointer shrink-0 ${
                activeCategory === cat.id ? "glass-pill-active" : "text-fg-2 hover:text-fg"
              }`}
            >
              {cat.label.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {/* Cuadrícula de emojis con scroll */}
      <div className="overflow-y-auto custom-scrollbar flex-1 max-h-56 pr-0.5 space-y-2.5">
        {filteredGroups.length === 0 ? (
          <div className="py-6 text-center text-xs text-fg-3">
            <p>No se encontraron emojis para &ldquo;{search}&rdquo;</p>
            <button
              type="button"
              onClick={() => onPick(search.trim())}
              className="glass-btn mt-2 px-3 py-1.5 text-xs text-fg"
            >
              Usar &ldquo;{search.trim()}&rdquo; como emoji
            </button>
          </div>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.id}>
              <p className="text-xs font-medium text-fg-3 mb-1 flex items-center justify-between">
                <span>{group.label}</span>
                <span className="font-mono text-xs tabular-nums">{group.emojis.length}</span>
              </p>
              <div className="grid grid-cols-8 gap-1">
                {[...new Set(group.emojis)].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onPick(emoji)}
                    title={emoji}
                    className={`h-8 w-8 rounded-md text-lg flex items-center justify-center transition-colors cursor-pointer active:scale-[0.98] ${
                      value === emoji ? "bg-accent-soft ring-1 ring-accent" : "hover:bg-raised"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pie: Pegar emoji personalizado o quitar */}
      <div className="pt-2 border-t border-line space-y-1.5 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onApplyCustom();
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={custom}
            onChange={(e) => onCustomChange(e.target.value)}
            placeholder="O pega tu propio emoji"
            maxLength={32}
            className="glass-input flex-1 min-w-0 px-2 py-1 text-xs text-fg placeholder:text-fg-3"
          />
          <button
            type="submit"
            disabled={!custom.trim()}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-accent hover:bg-accent-hover disabled:opacity-40 text-accent-ink transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            Usar
          </button>
        </form>

        <button
          type="button"
          onClick={onClear}
          className="w-full flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-xs text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
        >
          <Ban size={14} strokeWidth={1.5} />
          <span>Sin emoji</span>
        </button>
      </div>
    </div>
  );
}
