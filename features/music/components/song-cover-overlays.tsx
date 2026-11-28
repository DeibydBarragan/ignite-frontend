import { Loader2, ListPlus, Plus } from "lucide-react";

export type FeedbackStatus = "idle" | "visible" | "fading";

export interface SongCoverOverlaysProps {
  isLoadingPlay: boolean;
  nextFeedback: FeedbackStatus;
  queueFeedback: FeedbackStatus;
  showEqualizer: boolean;
}

/**
 * Overlays de la carátula: carga de reproducción, feedback progresivo de Sig/cola y ecualizador.
 * Van sobre la portada, así que usan un velo negro fijo y no los tokens de tema.
 */
export function SongCoverOverlays({
  isLoadingPlay,
  nextFeedback,
  queueFeedback,
  showEqualizer,
}: SongCoverOverlaysProps) {
  const isNextActive = nextFeedback !== "idle";
  const isQueueActive = queueFeedback !== "idle";

  return (
    <>
      {/* 1. Loading Overlay when Play is clicked */}
      {isLoadingPlay && (
        <div className="absolute inset-0 bg-black/75 flex items-center justify-center z-30">
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-accent" />
        </div>
      )}

      {/* 2. Visual feedback animation when "Sig" is clicked (con desvanecimiento progresivo) */}
      {isNextActive && (
        <div
          className={`absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 z-30 pointer-events-none transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            nextFeedback === "fading"
              ? "opacity-0 scale-95"
              : "opacity-100 scale-100"
          }`}
        >
          <ListPlus size={16} strokeWidth={1.5} className="text-white" />
          <span className="px-2.5 py-0.5 rounded-md bg-black/70 text-white border border-white/10 text-xs font-medium">
            Siguiente en cola
          </span>
        </div>
      )}

      {/* 3. Visual feedback animation when "Añadir a la cola" completes (con desvanecimiento progresivo) */}
      {isQueueActive && (
        <div
          className={`absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 z-30 pointer-events-none transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            queueFeedback === "fading"
              ? "opacity-0 scale-95"
              : "opacity-100 scale-100"
          }`}
        >
          <Plus size={16} strokeWidth={1.5} className="text-accent" />
          <span className="px-2.5 py-0.5 rounded-md bg-black/70 text-white border border-white/10 text-xs font-medium">
            Añadido a la cola
          </span>
        </div>
      )}

      {/* 4. Equalizer overlay when playing */}
      {showEqualizer && !isNextActive && !isQueueActive && (
        <div className="absolute inset-0 bg-black/75 flex items-center justify-center z-10 pointer-events-none">
          <div className="flex items-end justify-center gap-1.5 h-8">
            <span className="w-1.5 bg-accent rounded-full cover-eq-1" />
            <span className="w-1.5 bg-accent rounded-full cover-eq-2" />
            <span className="w-1.5 bg-accent rounded-full cover-eq-3" />
            <span className="w-1.5 bg-accent rounded-full cover-eq-4" />
            <span className="w-1.5 bg-accent rounded-full cover-eq-5" />
          </div>
        </div>
      )}
    </>
  );
}
