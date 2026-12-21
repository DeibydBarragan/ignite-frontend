"use client";

import { useArtistSupport } from "@/lib/discovery-rollout";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { detectPlatform } from "@/lib/formatters";
import type { MusicPlatform, SearchScope } from "@/types/music";
import type { PendingAction } from "@/types/player";
import { VoiceSearch } from "./voice-search";
import { Button } from "@/components/ui/button";
import { Link2, Plus, ListPlus, X } from "lucide-react";

export function detectInputPlatform(text: string): "spotify" | "youtube" | null {
  const found = detectPlatform(text);
  if (found) return found;
  const t = text.trim().toLowerCase();
  if (t.startsWith("http://") || t.startsWith("https://")) return "spotify";
  return null;
}

const SCOPE_OPTIONS: { id: SearchScope; label: string }[] = [
  { id: "all", label: "Todo" },
  { id: "favorites", label: "Favoritos" },
  { id: "youtube", label: "YouTube" },
  { id: "artists", label: "Artistas" },
  { id: "playlists", label: "Playlists" },
];

export interface MusicSearchBarProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  isUrl: boolean;
  detectedPlatform: MusicPlatform | null;
  isImporting: boolean;
  isPlayerBusy: boolean;
  online: boolean;
  pendingAction: PendingAction;
  scope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
  onSubmit: (rawQuery: string, opts?: { next?: boolean; skip?: boolean }) => void;
  /** Contenido que comparte la fila con el buscador (las pestañas del catálogo). */
  trailing?: ReactNode;
}

export function MusicSearchBar({
  searchInput,
  onSearchInputChange,
  isUrl,
  detectedPlatform,
  isImporting,
  isPlayerBusy,
  online,
  pendingAction,
  scope,
  onScopeChange,
  onSubmit,
  trailing,
}: MusicSearchBarProps) {
  const artistsEnabled = useArtistSupport();
  const [isFocused, setIsFocused] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const scopeRef = useRef<HTMLDivElement>(null);
  const hasText = searchInput.length > 0;
  // El alcance de la búsqueda solo se muestra al enfocar el campo o mientras hay texto. Con un enlace no aplica.
  const showScope = !isUrl && (isFocused || hasText);
  const artistMode = !isUrl && scope === "artists";

  const handleImport = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (artistMode || !online || isPlayerBusy) return;
    onSubmit(searchInput);
  };

  // El foco cuenta solo en el campo y en el alcance. Las pestañas del catálogo, que comparten la fila, no lo activan.
  const clearSearch = () => {
    onSearchInputChange("");
    formRef.current?.querySelector("input")?.focus({ preventScroll: true });
    setIsFocused(false);
  };
  const handleFocus = () => setIsFocused(true);
  // Al pulsar fuera, el campo pierde el foco antes del clic. Esperar al clic
  // evita que el selector de ámbito desplace el control que se iba a pulsar.
  const pointerDown = useRef(false);
  useEffect(() => {
    if (!isFocused) return;
    const start = () => { pointerDown.current = true; };
    const finish = () => {
      pointerDown.current = false;
      const target = document.activeElement;
      if (!formRef.current?.contains(target) && !scopeRef.current?.contains(target)) setIsFocused(false);
    };
    document.addEventListener("pointerdown", start, true);
    document.addEventListener("click", finish, true);
    document.addEventListener("pointercancel", finish, true);
    return () => {
      pointerDown.current = false;
      document.removeEventListener("pointerdown", start, true);
      document.removeEventListener("click", finish, true);
      document.removeEventListener("pointercancel", finish, true);
    };
  }, [isFocused]);
  const handleBlur = (e: React.FocusEvent) => {
    if (pointerDown.current) return;
    const next = e.relatedTarget;
    if (next instanceof Node && (formRef.current?.contains(next) || scopeRef.current?.contains(next))) return;
    setIsFocused(false);
  };

  const direct = !artistMode && searchInput.trim().length > 0;
  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <form
          ref={formRef}
          onSubmit={handleImport}
          onFocus={handleFocus}
          onBlur={handleBlur}
          role="search" aria-label="Buscar en Ignite" className="relative w-full min-w-0 lg:flex-1"
        >
          <div className="relative flex w-full items-center">
            {isUrl ? (
              <Link2 size={16} strokeWidth={1.5} className="absolute left-3.5 text-accent" />
            ) : (
              <VoiceSearch confirm={onSearchInputChange} disabled={isImporting} />
            )}

            <input
              type="text"
              placeholder={
                artistMode ? "Buscar artistas en YouTube Music" : scope === "playlists"
                  ? "Buscar playlists o pegar enlace"
                  : "Buscar canción, artista o enlace"
              }
              aria-label={artistMode ? "Buscar artistas" : scope === "playlists" ? "Buscar playlists" : "Reproducir o buscar canción"}
              value={searchInput}
              disabled={isImporting}
              onClick={handleFocus}
              onChange={(e) => onSearchInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && !document.querySelector('[role="dialog"][aria-modal="true"]')) clearSearch();
              }}
              className={`glass-input h-11 w-full pl-11 text-sm text-fg placeholder:text-fg-2 ${
                !hasText ? "pr-3" : !direct ? "pr-12" : isUrl ? "pr-12 sm:pr-76" : "pr-12 sm:pr-60"
              } ${isImporting ? "cursor-not-allowed opacity-60" : ""}`}
            />

            {hasText && <button type="button" onClick={clearSearch} title="Borrar búsqueda (Esc)" aria-label="Borrar búsqueda"
              className={`absolute grid size-11 place-items-center rounded-lg text-fg-2 hover:text-fg ${direct ? isUrl ? "right-0 sm:right-64" : "right-0 sm:right-48" : "right-0"}`}>
              <X size={16} />
            </button>}
          </div>
          {direct && (
            <div className="mt-2 flex items-center gap-2 sm:absolute sm:inset-y-0 sm:right-1.5 sm:mt-0 sm:gap-1">
              {isUrl && <span className="px-1 text-xs capitalize text-fg-2">{detectedPlatform}</span>}
              <Button variant="outline" className="ui-target flex-1 sm:flex-none sm:w-24"
                onPress={() => onSubmit(searchInput, { next: true })}
                isDisabled={!online || isPlayerBusy} isLoading={isImporting && pendingAction === "playNext"}
                title="Reproducir a continuación">
                <ListPlus size={15}/> Siguiente
              </Button>
              <Button type="submit" variant="solid" className="ui-target flex-1 sm:flex-none sm:w-20"
                isDisabled={!online || isPlayerBusy} isLoading={isImporting && pendingAction === "queue"}
                title="Añadir al final de la cola">
                <Plus size={15}/> Encolar
              </Button>
            </div>
          )}
        </form>

        {trailing}
      </div>

      {/* Alcance de la búsqueda */}
      {showScope && (
        <div
          ref={scopeRef}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onMouseDown={(e) => e.preventDefault()}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="hidden text-xs text-fg-2 sm:block">Buscar en</span>
          <div
            role="radiogroup"
            aria-label="Dónde buscar"
            className="flex w-full flex-wrap items-center gap-0.5 rounded-xl bg-raised p-1 sm:w-auto"
          >
            {SCOPE_OPTIONS.filter(option => artistsEnabled || option.id !== "artists").map((opt) => {
              const selected = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onScopeChange(opt.id)}
                  className={`ui-target flex-auto cursor-pointer rounded-lg px-1 py-2 text-xs font-medium transition-colors sm:px-2.5 ${
                    selected ? "bg-card text-accent shadow-sm" : "text-fg-2 hover:text-fg"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
