"use client";

import { useState } from "react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { useQueueEditing } from "@/hooks/use-queue-editing";
import { useFavorites } from "@/context/favorites-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { formatDuration } from "@/lib/formatters";
import { SortableQueueItem } from "./queue-item";
import { BalanceButtons } from "./balance-buttons";
import { QueueNowPlaying } from "./queue-now-playing";
import { ListMusic, Trash2, Music, Loader2, GripVertical, AlertTriangle, Clock } from "lucide-react";

export function QueueDrawer({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);

  const queue = useQueueStore((s) => s.queue);
  const removingSongId = useQueueStore((s) => s.removingSongId);
  const isReordering = useQueueStore((s) => s.isReordering);
  const { moveQueueSong, jumpToQueueSong, removeFromQueue, clearQueue } = useQueueEditing();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    if (isPlayerBusy) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = Number(active.id);
    const to = Number(over.id);
    if (Number.isNaN(from) || Number.isNaN(to)) return;
    if (from < 0 || to < 0 || from >= queue.length || to >= queue.length) return;
    moveQueueSong(from, to);
  };

  const totalQueueSeconds = queue.reduce((acc, curr) => acc + curr.duration, 0);

  if (!isOpen) return null;

  return (
    <>
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      icon={<ListMusic size={16} strokeWidth={1.5} />}
      title="Cola de reproducción"
      subtitle={`${queue.length} ${queue.length === 1 ? "tema" : "temas"} en espera · ${formatDuration(totalQueueSeconds)} aprox.`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            variant="danger-soft"
            size="sm"
            onPress={() => setIsConfirmClearOpen(true)}
            isDisabled={queue.length === 0 || isReordering || isPlayerBusy || !!removingSongId}
            className="flex items-center gap-1.5"
          >
            {pendingAction === "clear" ? (
              <>
                <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                <span>Vaciando</span>
              </>
            ) : (
              <>
                <Trash2 size={14} strokeWidth={1.5} />
                <span>Vaciar cola</span>
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onPress={onClose}
          >
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Current Song Section */}
        {currentSong && (
          <QueueNowPlaying
            song={currentSong}
            isPlaying={isPlaying}
            isFav={isFavorite(currentSong.id) || isFavorite(currentSong.url)}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {queue.length > 1 && <BalanceButtons disabled={isPlayerBusy || isReordering || !!removingSongId} />}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs text-fg-2">
            <h3 className="text-sm font-semibold text-fg">A continuación ({queue.length})</h3>
            {isReordering ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-fg-2">
                <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                Actualizando orden
              </span>
            ) : queue.length > 1 && !isPlayerBusy ? (
              <span className="flex items-center gap-1 text-xs text-fg-3">
                <GripVertical size={14} strokeWidth={1.5} />
                Arrastra para reordenar
              </span>
            ) : null}
          </div>

          {queue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-8 text-center">
              <Music size={16} strokeWidth={1.5} className="mx-auto mb-2 text-fg-3" />
              <p className="text-xs font-medium text-fg-2">
                La cola está vacía
              </p>
              <p className="mt-1 text-xs text-fg-3">
                Añade temas desde el catálogo musical o pega un enlace de YouTube o Spotify.
              </p>
            </div>
          ) : (
            <div className={`relative transition-opacity duration-150 ${isReordering || !!removingSongId || isPlayerBusy ? "pointer-events-none opacity-60 select-none" : ""}`}>
              <DndContext
                sensors={sensors}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={queue.map((_, index) => String(index))}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="divide-y divide-line">
                    {queue.map((song, index) => (
                      <SortableQueueItem
                        key={song.id + "-" + index}
                        id={String(index)}
                        song={song}
                        index={index}
                        isLast={index === queue.length - 1}
                        disabled={isPlayerBusy || isReordering || !!removingSongId}
                        removing={removingSongId === song.id}
                        onMove={moveQueueSong}
                        onJump={jumpToQueueSong}
                        onRemove={removeFromQueue}
                        isFav={isFavorite(song.id) || isFavorite(song.url)}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          )}
        </div>
      </div>
    </GlassModal>

    {/* Modal para Confirmar Vaciado de la Cola */}
    <ConfirmDialog
      isOpen={isConfirmClearOpen}
      onClose={() => setIsConfirmClearOpen(false)}
      onConfirm={() => {
        setIsConfirmClearOpen(false);
        clearQueue();
      }}
      maxWidth="md"
      icon={<Trash2 size={16} strokeWidth={1.5} className="text-danger" />}
      title="Vaciar cola de reproducción"
      subtitle="¿Seguro que deseas eliminar todas las canciones en espera?"
      cancelText="Conservar cola"
      confirmText={pendingAction === "clear" ? "Vaciando" : "Vaciar cola ahora"}
      confirmVariant="danger"
      confirmIcon={<Trash2 size={14} strokeWidth={1.5} />}
      isLoading={pendingAction === "clear"}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-raised p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-card text-fg-2">
            <ListMusic size={16} strokeWidth={1.5} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-medium leading-tight text-fg">
              {queue.length} {queue.length === 1 ? "canción en espera" : "canciones en espera"}
            </h4>
            <div className="mt-1 flex items-center gap-2 font-mono text-xs text-fg-2">
              <Clock size={14} strokeWidth={1.5} className="text-fg-3" />
              <span>Duración total aproximada: ~{formatDuration(totalQueueSeconds)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
          <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            Esta acción eliminará todas las pistas pendientes de la lista para todos los miembros conectados al canal de voz de Discord. El tema que está sonando actualmente continuará hasta terminar.
          </p>
        </div>
      </div>
    </ConfirmDialog>
    </>
  );
}
