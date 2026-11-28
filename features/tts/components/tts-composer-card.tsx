"use client";

import { useMemo } from "react";
import type { VoiceItem } from "@/types/domain";
import { GlassSelect } from "@/components/ui/glass-select";
import { Mic, Send, Volume2, Loader2, Undo2, Redo2, X } from "lucide-react";

export interface TTSComposerCardProps {
  text: string;
  onTextChange: (value: string) => void;
  voices: VoiceItem[];
  selectedVoiceId: string;
  onVoiceChange: (value: string) => void;
  pitch: number;
  onPitchChange: (value: number) => void;
  rate: number;
  onRateChange: (value: number) => void;
  isSending: boolean;
  isPreviewing: boolean;
  isPhraseBusy: boolean;
  onPreview: () => void;
  onSend: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

export function TTSComposerCard({
  text,
  onTextChange,
  voices,
  selectedVoiceId,
  onVoiceChange,
  pitch,
  onPitchChange,
  rate,
  onRateChange,
  isSending,
  isPreviewing,
  isPhraseBusy,
  onPreview,
  onSend,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onKeyDown,
}: TTSComposerCardProps) {
  const maxChars = 300;
  const charsLeft = maxChars - text.length;

  const voiceOptions = useMemo(() => {
    return voices.map((v) => ({
      value: v.id,
      label: v.name,
      flag: v.flag,
      subtitle: v.gender,
    }));
  }, [voices]);

  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-raised text-fg-2">
          <Mic size={16} strokeWidth={1.5} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-fg">Sintetizador de voz (TTS)</h3>
          <p className="text-xs text-fg-2">
            Voces neuronales de Microsoft y Loquendo conectadas en vivo con tu bot.
          </p>
        </div>
      </div>

      {/* Text Area */}
      <div className="relative mb-3">
        <textarea
          rows={4}
          maxLength={maxChars}
          placeholder="Escribe el mensaje que dirá el bot en Discord..."
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={onKeyDown}
          className="glass-input w-full p-3.5 pb-8 text-xs text-fg placeholder:text-fg-3 resize-none"
        />

        {/* Barra inferior del textarea: Botones de historial (Deshacer/Rehacer/Limpiar) y contador */}
        <div className="absolute bottom-2 left-3 flex items-center gap-1.5">
          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Volver al texto anterior (Ctrl+Z)"
              aria-label="Volver al texto anterior"
              className="inline-flex items-center gap-1 px-2 h-6 rounded-md text-xs font-medium text-fg-3 hover:text-fg hover:bg-raised disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Undo2 size={12} strokeWidth={1.5} />
              <span>Anterior</span>
            </button>
          )}

          {onRedo && canRedo && (
            <button
              type="button"
              onClick={onRedo}
              title="Rehacer texto (Ctrl+Y o Ctrl+Shift+Z)"
              aria-label="Rehacer texto"
              className="inline-flex items-center gap-1 px-2 h-6 rounded-md text-xs font-medium text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
            >
              <Redo2 size={12} strokeWidth={1.5} />
              <span className="hidden sm:inline">Rehacer</span>
            </button>
          )}

          {text.length > 0 && (
            <button
              type="button"
              onClick={() => onTextChange("")}
              title="Limpiar texto"
              aria-label="Limpiar texto"
              className="inline-flex items-center px-1.5 h-6 rounded-md text-fg-3 hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
            >
              <X size={12} strokeWidth={1.5} />
            </button>
          )}
        </div>

        <span
          className={`absolute bottom-2.5 right-3 text-xs font-mono tabular-nums ${
            charsLeft < 30 ? "text-warning" : "text-fg-3"
          }`}
        >
          {charsLeft} caracteres restantes
        </span>
      </div>

      {/* Voice Selector & Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-3.5 rounded-xl border border-line bg-raised mb-4">
        {/* Voice Dropdown */}
        <div>
          <label className="block mb-1 text-xs font-medium text-fg-2">Voz seleccionada</label>
          <GlassSelect
            value={selectedVoiceId}
            onChange={onVoiceChange}
            options={voiceOptions}
            size="sm"
          />
        </div>

        {/* Pitch Slider */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-medium text-fg-2">Tono</label>
            <span className="text-xs font-mono tabular-nums text-fg-2">{pitch.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.6"
            max="1.6"
            step="0.1"
            value={pitch}
            onChange={(e) => onPitchChange(Number(e.target.value))}
            className="w-full h-1 rounded-full appearance-none cursor-pointer bg-fg/15 accent-accent"
          />
        </div>

        {/* Rate / Speed Slider */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-medium text-fg-2">Velocidad</label>
            <span className="text-xs font-mono tabular-nums text-fg-2">{rate.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.6"
            max="1.6"
            step="0.1"
            value={rate}
            onChange={(e) => onRateChange(Number(e.target.value))}
            className="w-full h-1 rounded-full appearance-none cursor-pointer bg-fg/15 accent-accent"
          />
        </div>
      </div>

      {/* Action Row */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onPreview}
          disabled={!text.trim() || isPreviewing || isSending || isPhraseBusy}
          className="glass-btn h-8 px-3 text-xs text-fg-2 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isPreviewing ? <Loader2 size={13} className="animate-spin" /> : <Volume2 size={13} strokeWidth={1.5} />}
          <span>Probar en navegador</span>
        </button>

        <button
          onClick={onSend}
          disabled={!text.trim() || isSending || isPhraseBusy || isPreviewing}
          className="h-8 px-4 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSending ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Emitiendo</span>
            </>
          ) : (
            <>
              <Send size={13} strokeWidth={1.5} />
              <span>Emitir en Discord</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
