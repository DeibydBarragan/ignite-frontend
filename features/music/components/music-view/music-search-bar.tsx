"use client";

import { useArtistSupport } from "@/lib/discovery-rollout";
import { useRef, useState, type ReactNode } from "react";
import type { MusicPlatform, SearchScope } from "@/types/music";
import type { PendingAction } from "@/types/player";
import { VoiceSearch } from "./voice-search";
import { Link2, Plus, ListPlus, Loader2, X } from "lucide-react";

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
    if (artistMode) return;
    onSubmit(searchInput);
  };

  // El foco cuenta solo en el campo y en el alcance. Las pestañas del catálogo, que comparten la fila, no lo activan.
  const handleFocus = () => setIsFocused(true);
  const handleBlur = (e: React.FocusEvent) => {
    const next = e.relatedTarget;
    if (next instanceof Node && (formRef.current?.contains(next) || scopeRef.current?.contains(next))) return;
    setIsFocused(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          ref={formRef}
          onSubmit={handleImport}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className="relative w-full lg:min-w-0 lg:flex-1"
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
                  ? "Buscar playlists en YouTube o pegar enlace"
                  : "Buscar canción, artista o pegar enlace de YouTube / Spotify..."
              }
              aria-label={artistMode ? "Buscar artistas" : scope === "playlists" ? "Buscar playlists" : "Reproducir o buscar canción"}
              value={searchInput}
              disabled={isImporting}
              onChange={(e) => onSearchInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && !document.querySelector('[role="dialog"][aria-modal="true"]')) onSearchInputChange("");
              }}
              className={`glass-input w-full py-2.5 pl-10 text-xs text-fg placeholder:text-fg-3 ${
                artistMode ? "pr-10" : hasText ? "pr-56 sm:pr-64" : "pr-3"
              } ${isImporting ? "cursor-not-allowed opacity-60" : ""}`}
            />

            {/* Plataforma detectada, borrar y acciones directas */}
            {hasText && (
              <div className="absolute right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSearchInputChange("")}
                  title="Borrar búsqueda (Esc)"
                  aria-label="Borrar búsqueda"
                  className="cursor-pointer rounded-md p-1 text-fg-3 transition-colors hover:bg-raised hover:text-fg"
                >
                  <X size={14} strokeWidth={1.5} />
                </button>
                {isUrl && (
                  <span className="hidden rounded-md bg-raised px-2 py-0.5 font-mono text-xs text-fg-2 sm:inline-block">
                    {detectedPlatform}
                  </span>
                )}
                {!artistMode && searchInput.trim().length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSubmit(searchInput, { next: true })}
                      disabled={isPlayerBusy}
                      title="Reproducir a continuación (saltarse la cola)"
                      className={`flex items-center gap-1 rounded-lg border border-line bg-raised px-2.5 py-1 text-xs font-medium text-fg transition-colors ${
                        isPlayerBusy
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:text-accent active:scale-[0.98]"
                      }`}
                    >
                      {isImporting && pendingAction === "playNext" ? (
                        <>
                          <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                          <span>Sig</span>
                        </>
                      ) : (
                        <>
                          <ListPlus size={14} strokeWidth={1.5} />
                          <span>Siguiente</span>
                        </>
                      )}
                    </button>
                    <button
                      type="submit"
                      disabled={isPlayerBusy}
                      title="Añadir al final de la cola"
                      className={`flex items-center gap-1 rounded-lg bg-accent px-3 py-1 text-xs font-medium text-accent-ink transition-colors ${
                        isPlayerBusy
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:bg-accent-hover active:scale-[0.98]"
                      }`}
                    >
                      {isImporting && pendingAction === "queue" ? (
                        <>
                          <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                          <span>Encolando</span>
                        </>
                      ) : (
                        <>
                          <Plus size={14} strokeWidth={1.5} />
                          <span>Encolar</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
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
          className="flex flex-wrap items-center gap-2 px-1"
        >
          <span className="text-xs text-fg-3">Buscar en</span>
          <div
            role="radiogroup"
            aria-label="Dónde buscar"
            className="flex max-w-full flex-wrap items-center gap-0.5 rounded-2xl border border-line bg-raised p-0.5"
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
                  className={`cursor-pointer rounded-full px-1.5 py-1.5 text-xs font-medium transition-colors sm:px-2.5 ${
                    selected ? "bg-accent text-accent-ink" : "text-fg-2 hover:text-fg"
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
