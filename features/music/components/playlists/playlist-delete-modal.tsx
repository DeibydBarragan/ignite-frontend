"use client";

import type { UserPlaylist } from "@/types/domain";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CoverImage } from "@/components/ui/cover-image";
import { Trash2, AlertTriangle, Music2 } from "lucide-react";

export interface PlaylistDeleteModalProps {
  playlist: UserPlaylist | null;
  onClose: () => void;
  onConfirm: (id: string, name: string) => Promise<void>;
}

export function PlaylistDeleteModal({
  playlist,
  onClose,
  onConfirm,
}: PlaylistDeleteModalProps) {
  return (
    <ConfirmDialog
      isOpen={!!playlist}
      onClose={onClose}
      onConfirm={async () => {
        if (!playlist) return;
        const target = playlist;
        onClose();
        await onConfirm(target.id, target.name);
      }}
      maxWidth="md"
      icon={<Trash2 size={16} strokeWidth={1.5} className="text-danger" />}
      title="Eliminar playlist"
      subtitle={playlist ? `¿Seguro que deseas eliminar «${playlist.name}»?` : undefined}
      confirmText="Eliminar definitivamente"
      confirmVariant="danger"
      confirmIcon={<Trash2 size={14} strokeWidth={1.5} />}
    >
      {playlist && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-raised p-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              <CoverImage src={playlist.cover} alt={playlist.name} sizes="56px" className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-sm font-medium leading-tight text-fg">
                {playlist.name}
              </h4>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-line bg-card px-2 py-0.5 text-xs font-medium text-fg-2">
                  {playlist.source === "spotify" ? "Spotify" : "YouTube"}
                </span>
                <span className="flex items-center gap-1 font-mono text-xs text-fg-2">
                  <Music2 size={14} strokeWidth={1.5} className="text-fg-3" />
                  {playlist.tracks?.length ?? 0} temas
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
            <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              Esta playlist se eliminará de tu biblioteca de Ignite. Las canciones seguirán existiendo en tu cuenta de origen.
            </p>
          </div>
        </div>
      )}
    </ConfirmDialog>
  );
}
