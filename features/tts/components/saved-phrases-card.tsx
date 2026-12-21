"use client";

import { useRef, useState } from "react";
import type { VoiceItem, SavedPhrase } from "@/types/domain";
import { Popover } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Bookmark, Play, Trash2, ArrowUpLeft, Radio, Loader2, MoreHorizontal } from "lucide-react";

export interface SavedPhrasesListProps {
  phrases: SavedPhrase[];
  isLoading: boolean;
  voices: VoiceItem[];
  playingPhraseId: string | null;
  emittingPhraseId: string | null;
  isComposerBusy: boolean;
  onDeleteRequest: (phrase: SavedPhrase) => void;
  onLoadToComposer: (phrase: SavedPhrase) => void;
  onPreview: (phrase: SavedPhrase) => void;
  onEmit: (phrase: SavedPhrase) => void;
}

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-xs transition-colors";

/** Acciones secundarias de una frase: cargarla al editor o eliminarla. */
function PhraseMenu({ disabled, onLoad, onDelete }: { disabled: boolean; onLoad: () => void; onDelete: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={anchorRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="Más acciones de la frase"
        title="Más acciones"
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-fg-3 transition-colors hover:bg-card hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MoreHorizontal size={14} strokeWidth={1.5} />
      </button>
      <Popover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        anchor={anchorRef}
        label="Acciones de la frase"
        sheetOnMobile={false}
        className="w-48"
      >
        <button
          type="button"
          onClick={() => {
            setIsOpen(false);
            onLoad();
          }}
          className={`${MENU_ITEM} text-fg hover:bg-raised`}
        >
          <ArrowUpLeft size={14} strokeWidth={1.5} className="text-fg-3" />
          <span>Cargar al editor</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setIsOpen(false);
            onDelete();
          }}
          className={`${MENU_ITEM} text-fg-2 hover:bg-raised hover:text-danger`}
        >
          <Trash2 size={14} strokeWidth={1.5} />
          <span>Eliminar frase</span>
        </button>
      </Popover>
    </div>
  );
}

/** Lista de frases guardadas. El encabezado y "Nueva frase" viven en el panel lateral. */
export function SavedPhrasesList({
  phrases,
  isLoading,
  voices,
  playingPhraseId,
  emittingPhraseId,
  isComposerBusy,
  onDeleteRequest,
  onLoadToComposer,
  onPreview,
  onEmit,
}: SavedPhrasesListProps) {
  if (isLoading) return <SavedPhrasesSkeleton />;

  if (phrases.length === 0) {
    return (
      <div className="px-2 py-8 text-center">
        <Bookmark size={28} strokeWidth={1.5} className="mx-auto mb-2 text-fg-3" />
        <p className="text-xs text-fg-2">No tienes frases guardadas aún.</p>
        <p className="mt-1 text-xs text-fg-3">Crea una frase para reproducirla con un solo clic.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {phrases.map((phrase) => {
        const voiceInfo = voices.find((v) => v.id === phrase.voice);
        const isPlaying = playingPhraseId === phrase.id;
        const isEmitting = emittingPhraseId === phrase.id;
        const isPhraseBusy = isPlaying || isEmitting || isComposerBusy || !!playingPhraseId || !!emittingPhraseId;
        const voiceLabel = voiceInfo ? `${voiceInfo.flag} ${voiceInfo.name}` : phrase.voice;

        return (
          <div key={phrase.id} className="flex h-14 items-center gap-2 rounded-lg border border-line bg-raised px-3">
            <div className="min-w-0 flex-1">
              <h5 className="truncate text-sm font-medium text-fg" title={phrase.title}>
                {phrase.title}
              </h5>
              <p className="truncate text-xs text-fg-3" title={phrase.text}>
                {voiceLabel} · &ldquo;{phrase.text}&rdquo;
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => onPreview(phrase)}
                disabled={isPhraseBusy}
                title="Probar en este dispositivo"
                aria-label={`Probar «${phrase.title}» en el navegador`}
                className="glass-btn flex h-7 w-7 items-center justify-center text-fg-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isPlaying ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} strokeWidth={1.5} />}
              </button>

              <button
                onClick={() => onEmit(phrase)}
                disabled={isPhraseBusy}
                title="Emitir en Discord"
                className="glass-btn flex h-7 items-center gap-1 px-2 text-xs text-fg disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isEmitting ? <Loader2 size={12} className="animate-spin" /> : <Radio size={12} strokeWidth={1.5} />}
                <span>Emitir</span>
              </button>

              <PhraseMenu
                disabled={isPhraseBusy}
                onLoad={() => onLoadToComposer(phrase)}
                onDelete={() => onDeleteRequest(phrase)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Placeholder con la MISMA altura que una fila de frase guardada (h-14). */
export function PhraseSkeleton() {
  return (
    <div className="flex h-14 items-center gap-2 rounded-lg border border-line bg-raised px-3" aria-hidden="true">
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3 w-2/5 rounded-md" />
        <Skeleton className="h-2.5 w-4/5 rounded-md" />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Skeleton className="h-7 w-7 rounded-md" />
        <Skeleton className="h-7 w-16 rounded-md" />
        <Skeleton className="h-7 w-7 rounded-md" />
      </div>
    </div>
  );
}

/** Lista de placeholders de frases, para la carga de la tarjeta. */
export function SavedPhrasesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-1.5" aria-busy="true" aria-label="Cargando frases guardadas">
      {Array.from({ length: count }).map((_, i) => (
        <PhraseSkeleton key={i} />
      ))}
    </div>
  );
}
