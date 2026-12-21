"use client";

import { VoiceSliders } from "@/components/ui/audio-slider";

import { useMemo } from "react";
import type { VoiceItem } from "@/types/domain";
import { GlassSelect } from "@/components/ui/glass-select";
import { Button } from "@/components/ui/button";
import { Mic, Send, Volume2, Undo2, Redo2, X } from "lucide-react";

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
    <div className="glass-card min-w-0 p-4 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-raised text-fg-2">
          <Mic size={16} strokeWidth={1.5} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-fg">Sintetizador de voz (TTS)</h3>
          <p className="text-xs text-fg-2">
            Prueba la voz en este dispositivo antes de emitir el mensaje en el canal de voz.
          </p>
        </div>
      </div>

      {/* Texto e historial */}
      <div className="relative mb-3">
        <textarea
          rows={4} aria-label="Mensaje de voz"
          maxLength={maxChars}
          placeholder="Escribe el mensaje que dirá el bot en Discord..."
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={onKeyDown}
          className="glass-input block w-full p-3 text-base sm:text-sm text-fg placeholder:text-fg-3 resize-none"
        />

        <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            {onUndo && (
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Volver al texto anterior (Ctrl+Z)"
                aria-label="Volver al texto anterior"
                className="ui-tool inline-flex items-center justify-center gap-1 px-2 h-8 rounded-md text-xs font-medium text-fg-3 hover:text-fg hover:bg-raised disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <Undo2 size={12} strokeWidth={1.5} />
                <span className="hidden sm:inline">Anterior</span>
              </button>
            )}

            {onRedo && canRedo && (
              <button
                type="button"
                onClick={onRedo}
                title="Rehacer texto (Ctrl+Y o Ctrl+Shift+Z)"
                aria-label="Rehacer texto"
                className="ui-tool inline-flex items-center justify-center gap-1 px-2 h-8 rounded-md text-xs font-medium text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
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
                className="ui-tool inline-flex items-center justify-center px-1.5 h-8 rounded-md text-fg-3 hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
              >
                <X size={12} strokeWidth={1.5} />
              </button>
            )}
          </div>

          <span
            className={`ml-auto text-xs tabular-nums ${
              charsLeft < 30 ? "text-warning" : "text-fg-3"
            }`}
          >
            <span className="hidden sm:inline">{charsLeft} caracteres restantes</span>
              <span className="sm:hidden">{text.length} / {maxChars}</span>
          </span>
        </div>
      </div>

      {/* Voz y ajustes de reproducción */}
      <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1.5fr)_1fr_1fr] gap-3.5 p-3.5 rounded-xl border border-line bg-raised mb-4">
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <label className="block mb-1 text-xs font-medium text-fg-2">Voz seleccionada</label>
          <GlassSelect title="Voz seleccionada"
            value={selectedVoiceId}
            onChange={onVoiceChange}
            options={voiceOptions}
            size="sm"
          />
        </div>

        <VoiceSliders pitch={pitch} rate={rate} onPitchChange={onPitchChange} onRateChange={onRateChange} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button size="md" className="ui-target" onPress={onPreview} isLoading={isPreviewing}
          disabled={!text.trim() || isSending || isPhraseBusy}>
          <Volume2 size={16} /> Probar en este dispositivo
        </Button>
        <Button size="md" className="ui-target" variant="solid" onPress={onSend} isLoading={isSending}
          disabled={!text.trim() || isPhraseBusy || isPreviewing}>
          <Send size={16} /> {isSending ? "Emitiendo" : "Emitir en Discord"}
        </Button>
      </div>
    </div>
  );
}
