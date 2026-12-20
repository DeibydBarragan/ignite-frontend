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
  saveLink: () => void;
  sync: boolean;
  setSync: (sync: boolean) => void;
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
  isImporting, sync, setSync, saveLink,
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

      {/* Importar una copia editable */}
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
                <span>Importar</span>
              </>
            )}
          </Button>
        </div>
        <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg" disabled={isImporting}>
          <legend className="sr-only">Modo de importación</legend>
          {[false, true].map(value => <label key={String(value)} className="flex items-center gap-2">
            <input type="radio" name="modo" className="accent-accent" checked={sync === value} onChange={() => setSync(value)} />
            {value ? "Sincronizada" : "Copia independiente"}
          </label>)}
          <button type="button" disabled={!importUrl.trim() || isImporting} onClick={saveLink}
            className="text-accent hover:underline disabled:text-fg-3 sm:ml-auto">Guardar solo enlace para Discord</button>
        </fieldset>
        <p className="text-xs text-fg-2">{sync
          ? "Revisa los cambios del original con Sincronizar y decide cuáles aplicar. Conservas tu orden."
          : "Guarda una copia editable en Ignite. Los cambios del original no la afectan."}</p>
      </form>
    </>
  );
}
