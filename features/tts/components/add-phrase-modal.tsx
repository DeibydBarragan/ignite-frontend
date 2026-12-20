"use client";

import { useState, useMemo } from "react";
import { GlassModal } from "@/components/ui/glass-modal";
import { pronounce, type Dictionary } from "@/lib/pronunciations";
import { soundApi } from "@/lib/sound-api";
import type { VoiceItem, SavedPhrase } from "@/types/domain";
import { createSavedPhrase } from "@/lib/phrases-service";
import { GlassSelect } from "@/components/ui/glass-select";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";
import { BookmarkPlus, Volume2, Loader2, Sparkles } from "lucide-react";

export function AddPhraseModal({
  isOpen,
  onClose,
  voices,
  userId,
  onPhraseAdded, words = [],
}: {
  words?: Dictionary;
  isOpen: boolean;
  onClose: () => void;
  voices: VoiceItem[];
  userId?: string;
  onPhraseAdded: (phrase: SavedPhrase) => void;
}) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("loquendo");
  const [pitch, setPitch] = useState(1.0);
  const [rate, setRate] = useState(1.0);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const voiceOptions = useMemo(() => {
    return voices.map((v) => ({
      value: v.id,
      label: v.name,
      flag: v.flag,
      subtitle: v.gender,
    }));
  }, [voices]);

  const handlePreview = async () => {
    if (!text.trim() || isPreviewing) return;
    setIsPreviewing(true);
    try {
      await soundApi.previewTTS({
        text: pronounce(text, words),
        voice: selectedVoice,
        pitch,
        rate,
      });
    } catch (err) {
      logger.error(err);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim() || isSaving) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      const created = await createSavedPhrase({
        title: title.trim(),
        text: text.trim(),
        voice: selectedVoice,
        pitch,
        rate,
        userId,
      });

      onPhraseAdded(created);
      setTitle("");
      setText("");
      onClose();
    } catch (err) {
      logger.error("Error guardando frase:", err);
      setSaveError("No se pudo guardar en Supabase. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      icon={<BookmarkPlus size={20} strokeWidth={1.5} className="text-accent" />}
      title="Guardar nueva frase TTS"
      subtitle="Crea una frase personalizada con tu voz favorita para emitir cuando quieras"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onPress={handlePreview}
            isDisabled={!text.trim() || isPreviewing}
            className="flex items-center gap-1.5"
          >
            {isPreviewing ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Volume2 size={13} strokeWidth={1.5} />
            )}
            <span>Probar en navegador</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onPress={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="add-phrase-form"
              variant="solid"
              size="sm"
              isDisabled={!title.trim() || !text.trim() || isSaving}
              className="flex items-center gap-1.5"
            >
              {isSaving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Sparkles size={13} strokeWidth={1.5} />
              )}
              <span>Guardar frase</span>
            </Button>
          </div>
        </div>
      }
    >
      <form id="add-phrase-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div>
          <label className="block mb-1 text-xs font-medium text-fg-2">Título o nombre de la frase</label>
          <input
            type="text"
            required
            placeholder="Ej. Saludo de bienvenida, entrada épica, victoria"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="glass-input w-full px-3 py-2 text-xs text-fg placeholder:text-fg-3"
          />
        </div>

        {/* Message Text */}
        <div>
          <label className="block mb-1 text-xs font-medium text-fg-2">Texto a sintetizar</label>
          <textarea
            required
            rows={3}
            maxLength={300}
            placeholder="Escribe lo que dirá el bot"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="glass-input w-full p-3 text-xs text-fg placeholder:text-fg-3 resize-none"
          />
          <div className="flex justify-end text-xs font-mono tabular-nums text-fg-3 mt-1">
            {300 - text.length} caracteres disponibles
          </div>
        </div>

        {/* Voice Select */}
        <div>
          <label className="block mb-1 text-xs font-medium text-fg-2">Voz del sintetizador</label>
          <GlassSelect
            value={selectedVoice}
            onChange={setSelectedVoice}
            options={voiceOptions}
            size="md"
          />
        </div>

        {saveError && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
            {saveError}
          </p>
        )}

        {/* Pitch & Rate */}
        <div className="grid grid-cols-2 gap-3.5 p-3 rounded-xl border border-line bg-raised">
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
              onChange={(e) => setPitch(Number(e.target.value))}
              className="w-full h-1 rounded-full appearance-none cursor-pointer bg-fg/15 accent-accent"
            />
          </div>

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
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full h-1 rounded-full appearance-none cursor-pointer bg-fg/15 accent-accent"
            />
          </div>
        </div>
      </form>
    </GlassModal>
  );
}
