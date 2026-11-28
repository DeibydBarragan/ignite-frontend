"use client";

import { Search, Link2, Plus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PlaylistsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  importUrl: string;
  onImportUrlChange: (value: string) => void;
  importName: string;
  onImportNameChange: (value: string) => void;
  isImporting: boolean;
  onImport: (e?: React.FormEvent) => void;
}

export function PlaylistsToolbar({
  search,
  onSearchChange,
  importUrl,
  onImportUrlChange,
  importName,
  onImportNameChange,
  isImporting,
  onImport,
}: PlaylistsToolbarProps) {
  return (
    <>
      {/* Buscador de playlists */}
      <div className="relative flex items-center">
        <Search size={14} strokeWidth={1.5} className="pointer-events-none absolute left-3 text-fg-3" />
        <input
          type="text"
          placeholder="Buscar en tus playlists por nombre, artista o canción"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onSearchChange("");
          }}
          className="glass-input h-8 w-full pl-9 pr-9 text-xs placeholder:text-fg-3"
        />
        {search.length > 0 && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            title="Borrar búsqueda (Esc)"
            aria-label="Borrar búsqueda"
            className="absolute right-1.5 cursor-pointer rounded-md p-1 text-fg-3 transition-colors hover:bg-raised hover:text-fg"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Importar por link (solo se guarda el enlace) */}
      <form onSubmit={onImport} className="glass-panel space-y-3 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-fg">
          <Link2 size={14} strokeWidth={1.5} className="text-fg-3" />
          <span>Importar playlist por enlace</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px_auto]">
          <input
            type="text"
            placeholder="Enlace de Spotify o YouTube"
            value={importUrl}
            onChange={(e) => onImportUrlChange(e.target.value)}
            disabled={isImporting}
            className="glass-input h-8 w-full px-3 text-xs placeholder:text-fg-3 disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Nombre (opcional)"
            value={importName}
            onChange={(e) => onImportNameChange(e.target.value)}
            disabled={isImporting}
            maxLength={60}
            className="glass-input h-8 w-full px-3 text-xs placeholder:text-fg-3 disabled:opacity-60"
          />
          <Button
            type="submit"
            variant="solid"
            size="sm"
            isDisabled={!importUrl.trim() || isImporting}
          >
            {isImporting ? (
              <>
                <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                <span>Guardando</span>
              </>
            ) : (
              <>
                <Plus size={14} strokeWidth={1.5} />
                <span>Guardar</span>
              </>
            )}
          </Button>
        </div>
        <p className="text-xs text-fg-2">
          Solo se guarda el enlace: los temas siempre se sincronizan con el estado actual de la playlist. Usa el comando{" "}
          <span className="font-mono font-medium text-fg">playlists</span> en el bot para verlas en Discord.
        </p>
      </form>
    </>
  );
}
