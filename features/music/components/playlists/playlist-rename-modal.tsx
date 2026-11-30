"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Loader2 } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import type { UserPlaylist } from "@/types/domain";

interface PlaylistRenameModalProps {
  playlist: UserPlaylist;
  onClose: () => void;
  onSave: (id: string, name: string) => Promise<boolean>;
}

export function PlaylistRenameModal({ playlist, onClose, onSave }: PlaylistRenameModalProps) {
  const [name, setName] = useState(playlist.name);
  const [isSaving, setIsSaving] = useState(false);
  const trimmedName = name.trim();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedName || trimmedName === playlist.name || isSaving) return;
    setIsSaving(true);
    try {
      if (await onSave(playlist.id, trimmedName)) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <GlassModal
      isOpen
      onClose={onClose}
      isDismissable={!isSaving}
      maxWidth="sm"
      icon={<Pencil size={16} strokeWidth={1.5} />}
      title="Cambiar nombre"
      subtitle="El nombre se actualizará en tu biblioteca de Ignite."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2 text-xs font-medium text-fg-2">
          <span>Nombre de la playlist</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            required
            disabled={isSaving}
            className="glass-input h-10 w-full px-3 text-sm text-fg"
          />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={isSaving} className="glass-btn h-9 px-4 text-xs text-fg-2 disabled:opacity-50">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!trimmedName || trimmedName === playlist.name || isSaving}
            className="flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            Guardar nombre
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
