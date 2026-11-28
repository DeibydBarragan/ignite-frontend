"use client";

import { useState } from "react";
import { Volume2, Square, Languages, Sparkles } from "lucide-react";
import { GlassSelect } from "@/components/ui/glass-select";
import { Button } from "@/components/ui/button";
import { FALLBACK_VOICES } from "@/lib/sound-fallbacks";
import { soundApi } from "@/features/soundboard/services/sound-api";

export interface VoiceSpeechCardProps {
  language: string;
  onLanguageChange: (value: string) => void;
  ttsVoice: string;
  onTtsVoiceChange: (voice: string) => void;
  ttsPitch?: number;
  onTtsPitchChange?: (pitch: number) => void;
  ttsRate?: number;
  onTtsRateChange?: (rate: number) => void;
  ttsEnabled: boolean;
  onTtsEnabledChange: (enabled: boolean) => void;
}

const LANGUAGE_OPTIONS = [
  { value: "es", label: "Español (es) 🇪🇸" },
  { value: "en", label: "English (en) 🇺🇸" },
];

/**
 * Recognition language + confirmation voice (TTS voice, pitch, rate) + the TTS master switch.
 * The per-command reply templates live on the Comandos tab, next to each command.
 */
export function VoiceSpeechCard({
  language,
  onLanguageChange,
  ttsVoice,
  onTtsVoiceChange,
  ttsPitch = 1.0,
  onTtsPitchChange,
  ttsRate = 1.0,
  onTtsRateChange,
  ttsEnabled,
  onTtsEnabledChange,
}: VoiceSpeechCardProps) {
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  const handlePreviewVoice = async () => {
    if (isPlayingPreview) {
      soundApi.stopAudio();
      setIsPlayingPreview(false);
      return;
    }

    setIsPlayingPreview(true);
    try {
      await soundApi.previewTTS({
        text: "Confirmación de voz activada. Reproduciendo música en el canal.",
        voice: ttsVoice || "es-MX-DaliaNeural",
        rate: ttsRate,
        pitch: ttsPitch,
      });
    } catch {
      // Audio playback failed or aborted
    } finally {
      setIsPlayingPreview(false);
    }
  };

  const voiceOptions = FALLBACK_VOICES.map((v) => ({
    value: v.id,
    label: `${v.flag} ${v.name} (${v.gender})`,
  }));

  const activeVoiceInfo =
    FALLBACK_VOICES.find((v) => v.id === ttsVoice) || FALLBACK_VOICES[2];

  return (
    <div className="glass-card space-y-5 p-5 sm:p-6">
      {/* Header with the confirmation (TTS) master switch */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-fg-2">
            <Volume2 size={16} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-medium text-fg">Confirmación hablada (TTS)</h3>
              {activeVoiceInfo && (
                <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 font-mono text-xs text-fg-2">
                  <Sparkles size={14} strokeWidth={1.5} /> {activeVoiceInfo.flag} {activeVoiceInfo.name}
                </span>
              )}
            </div>
            <p className="text-sm text-fg-2">
              El bot responderá hablando en el canal con el mensaje configurado al ejecutar cada orden.
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer select-none items-center gap-3 self-start sm:self-center">
          <span className="text-sm text-fg-2">
            {ttsEnabled ? "Confirmación activa" : "Silencioso"}
          </span>
          <span className="relative inline-flex items-center">
            <input
              type="checkbox"
              checked={ttsEnabled}
              onChange={(e) => onTtsEnabledChange(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full border border-line bg-raised transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-fg-3 after:transition-transform after:content-[''] peer-checked:border-accent peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:bg-accent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40" />
          </span>
        </label>
      </div>

      {/* Language + confirmation voice */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-fg-2">
            <Languages size={16} strokeWidth={1.5} />
            <label className="text-sm font-medium text-fg">Idioma de reconocimiento (Whisper AI)</label>
          </div>
          <p className="text-xs text-fg-2">
            Optimiza el modelo Whisper de Groq para reconocer términos y acentos con alta precisión.
          </p>
          <div className="pt-1">
            <GlassSelect value={language} onChange={onLanguageChange} options={LANGUAGE_OPTIONS} size="md" />
          </div>
        </div>

        {/* Confirmation Voice (TTS) Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-fg-2">
              <Volume2 size={16} strokeWidth={1.5} />
              <label className="text-sm font-medium text-fg">Voz de la confirmación (TTS)</label>
            </div>

            {/* Test Voice Sample Button */}
            <Button size="sm" onClick={handlePreviewVoice} title="Escuchar una muestra de esta voz">
              {isPlayingPreview ? <Square size={12} strokeWidth={1.5} /> : <Volume2 size={14} strokeWidth={1.5} />}
              <span>{isPlayingPreview ? "Detener" : "Probar voz"}</span>
            </Button>
          </div>

          <p className="text-xs text-fg-2">
            Voz con la que el bot confirmará en el canal de voz cuando ejecutes una orden.
          </p>

          <div className="pt-1">
            <GlassSelect
              value={ttsVoice || "es-MX-DaliaNeural"}
              onChange={onTtsVoiceChange}
              options={voiceOptions}
              size="md"
            />
          </div>

          {/* Pitch & Rate Sliders */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-fg-2">Tono</label>
                <span className="font-mono text-xs tabular-nums text-fg">{ttsPitch.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.6"
                step="0.1"
                value={ttsPitch}
                onChange={(e) => onTtsPitchChange?.(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-fg-3/20 accent-accent"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-fg-2">Velocidad</label>
                <span className="font-mono text-xs tabular-nums text-fg">{ttsRate.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.6"
                step="0.1"
                value={ttsRate}
                onChange={(e) => onTtsRateChange?.(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-fg-3/20 accent-accent"
              />
            </div>
          </div>

          {activeVoiceInfo && <p className="pt-0.5 text-xs italic text-fg-3">{activeVoiceInfo.description}</p>}
        </div>
      </div>
    </div>
  );
}
