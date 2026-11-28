"use client";

import type { UserPlaylist } from "@/types/domain";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { Star, Loader2 } from "lucide-react";

export interface PlaylistFavModalProps {
  playlist: UserPlaylist | null;
  isFav: boolean;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function PlaylistFavModal({
  playlist,
  isFav,
  isProcessing,
  onClose,
  onConfirm,
}: PlaylistFavModalProps) {
  return (
    <GlassModal
      isOpen={!!playlist}
      onClose={() => !isProcessing && onClose()}
      maxWidth="md"
      icon={
        playlist && isFav ? (
          <Star size={16} strokeWidth={1.5} className="fill-current text-danger" />
        ) : (
          <Star size={16} strokeWidth={1.5} className="fill-current text-accent" />
        )
      }
      title={playlist && isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
      subtitle={
        playlist
          ? isFav
            ? `¿Deseas quitar «${playlist.name}» de tus favoritos?`
            : `¿Deseas guardar los temas de «${playlist.name}»?`
          : undefined
      }
      footer={
        <div className="flex w-full items-center justify-end gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onPress={onClose}
            isDisabled={isProcessing}
          >
            Cancelar
          </Button>
          <Button
            variant={playlist && isFav ? "danger" : "solid"}
            size="sm"
            isDisabled={isProcessing}
            onPress={onConfirm}
            className="flex items-center gap-1.5"
          >
            {isProcessing ? (
              <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Star size={14} strokeWidth={1.5} className="fill-current" />
            )}
            <span>
              {isProcessing
                ? "Procesando"
                : playlist && isFav
                ? "Quitar de favoritos"
                : "Confirmar y guardar"}
            </span>
          </Button>
        </div>
      }
    >
      {playlist && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-raised p-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              <CoverImage
                src={playlist.cover}
                alt={playlist.name}
                sizes="56px"
                className="w-full h-full"
                iconSize={24}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-sm font-medium text-fg">
                {playlist.name}
              </h4>
              <div className="mt-1 flex items-center gap-2 text-xs text-fg-2">
                <span className="capitalize">{playlist.source}</span>
                <span className="text-fg-3">•</span>
                <span>
                  {playlist.tracks.length > 0
                    ? `${playlist.tracks.length} temas`
                    : "Todos los temas de la playlist"}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-fg-2">
            {isFav
              ? "Se eliminarán las canciones de esta playlist de tu lista personal de favoritos de Discord."
              : "Esta acción añadirá las canciones de esta playlist a tu lista de favoritos de Discord para que puedas escucharlas en cualquier momento sin tener que buscar la playlist completa."}
          </p>
        </div>
      )}
    </GlassModal>
  );
}
