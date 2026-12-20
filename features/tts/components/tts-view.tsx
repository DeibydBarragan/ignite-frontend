"use client";

import { useState, useEffect } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { dictionarySchema, pronounce, type Dictionary } from "@/lib/pronunciations";
import { PronunciationDictionary } from "./pronunciation-dictionary";
import { useAuth } from "@/context/auth-context";
import { useTTS } from "@/context/tts-context";
import { soundApi } from "@/lib/sound-api";
import type { SavedPhrase } from "@/types/domain";
import { fetchSavedPhrases, deleteSavedPhrase } from "@/lib/phrases-service";
import { AddPhraseModal } from "./add-phrase-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TTSComposerCard } from "./tts-composer-card";
import { TTSSidePanel } from "./tts-side-panel";
import { useVoices } from "@/hooks/use-voices";
import { useToast } from "@/components/ui/toast";
import { useTextHistory } from "../hooks/use-text-history";
import { Trash2, Mic, AlertTriangle } from "lucide-react";

export function TTSView() {
  const { user } = useAuth();
  return <SpeechPanel key={user?.id ?? "guest"} />;
}
function SpeechPanel() {
  const { user } = useAuth();
  const [words, setWords] = useLocalStorage<Dictionary>(STORAGE_KEYS.pronunciations + (user?.id ?? "guest"), [], dictionarySchema);
  const { recentTTS, sendTTS } = useTTS();
  const { toast } = useToast();
  const voices = useVoices();
  const {
    text,
    setText,
    undo,
    redo,
    canUndo,
    canRedo,
    handleKeyDown,
  } = useTextHistory("");
  const [selectedVoiceId, setSelectedVoiceId] = useState("loquendo");
  const [pitch, setPitch] = useState(1.0);
  const [rate, setRate] = useState(1.0);
  const [isSending, setIsSending] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>([]);
  const [isLoadingPhrases, setIsLoadingPhrases] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [playingPhraseId, setPlayingPhraseId] = useState<string | null>(null);
  const [emittingPhraseId, setEmittingPhraseId] = useState<string | null>(null);
  const [phraseToDelete, setPhraseToDelete] = useState<SavedPhrase | null>(null);
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsLoadingPhrases(true);
      try {
        const data = await fetchSavedPhrases(user?.id);
        if (mounted) setSavedPhrases(data);
      } finally {
        if (mounted) setIsLoadingPhrases(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user?.id]);
  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || isSending) return;

    setIsSending(true);

    const res = await sendTTS(text.trim(), selectedVoiceId, pitch, rate, pronounce(text.trim(), words));

    if (res.success) {
      toast("Mensaje emitido en Discord con éxito.", "emit");
      setText("", true);
    } else {
      toast(res.error || "Error al emitir en Discord.", "error");
    }

    setIsSending(false);
  };
  const handlePreview = async () => {
    if (!text.trim() || isPreviewing) return;
    setIsPreviewing(true);
    try {
      await soundApi.previewTTS({
        text: pronounce(text.trim(), words),
        voice: selectedVoiceId,
        pitch,
        rate,
      });
    } catch {
      toast("No se pudo reproducir la vista previa.", "error");
    } finally {
      setIsPreviewing(false);
    }
  };
  const handlePreviewPhrase = async (phrase: SavedPhrase) => {
    setPlayingPhraseId(phrase.id);
    try {
      await soundApi.previewTTS({
        text: pronounce(phrase.text, words),
        voice: phrase.voice,
        pitch: phrase.pitch,
        rate: phrase.rate,
      });
    } catch {
      toast("Error al reproducir vista previa de la frase.", "error");
    } finally {
      setPlayingPhraseId(null);
    }
  };
  const handleSpeakPhrase = async (phrase: SavedPhrase) => {
    setEmittingPhraseId(phrase.id);
    const res = await sendTTS(phrase.text, phrase.voice, phrase.pitch, phrase.rate, pronounce(phrase.text, words));
    setEmittingPhraseId(null);

    if (res.success) {
      toast(`"${phrase.title}" emitida en Discord.`, "emit");
    } else {
      toast(res.error || "Error al emitir frase.", "error");
    }
  };
  const handleLoadToComposer = (phrase: SavedPhrase) => {
    setText(phrase.text, true);
    if (phrase.voice) setSelectedVoiceId(phrase.voice);
    if (phrase.pitch) setPitch(phrase.pitch);
    if (phrase.rate) setRate(phrase.rate);
    toast(`Frase cargada al editor.`, "info");
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* ─── Main TTS Composer (Left 2 columns) ────────────────── */}
      <div className="lg:col-span-2 space-y-4">
        <TTSComposerCard
          text={text}
          onTextChange={setText}
          onUndo={undo}
          onRedo={redo}
          canUndo={canUndo}
          canRedo={canRedo}
          onKeyDown={handleKeyDown}
          voices={voices}
          selectedVoiceId={selectedVoiceId}
          onVoiceChange={setSelectedVoiceId}
          pitch={pitch}
          onPitchChange={setPitch}
          rate={rate}
          onRateChange={setRate}
          isSending={isSending}
          isPreviewing={isPreviewing}
          isPhraseBusy={!!emittingPhraseId}
          onPreview={handlePreview}
          onSend={() => handleSend()}
        />
        <PronunciationDictionary entries={words} onChange={setWords} />
      </div>

      {/* ─── Frases guardadas y emisiones recientes (columna derecha) ────────── */}
      <div className="relative">
        <TTSSidePanel
          phrases={savedPhrases}
          isLoadingPhrases={isLoadingPhrases}
          recent={recentTTS}
          voices={voices}
          playingPhraseId={playingPhraseId}
          emittingPhraseId={emittingPhraseId}
          isComposerBusy={isSending}
          onNewPhrase={() => setIsAddModalOpen(true)}
          onDeleteRequest={setPhraseToDelete}
          onLoadToComposer={handleLoadToComposer}
          onPreview={handlePreviewPhrase}
          onEmit={handleSpeakPhrase}
        />
      </div>

      {/* Modal para Crear Nueva Frase */}
      <AddPhraseModal
        words={words} isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        voices={voices}
        userId={user?.id}
        onPhraseAdded={(newPhrase) => {
          setSavedPhrases((prev) => [newPhrase, ...prev]);
          toast(`Frase "${newPhrase.title}" guardada exitosamente.`, "success");
        }}
      />

      {/* Modal para Confirmar Eliminación de Frase */}
      <ConfirmDialog
        isOpen={!!phraseToDelete}
        onClose={() => setPhraseToDelete(null)}
        onConfirm={async () => {
          if (!phraseToDelete) return;
          const id = phraseToDelete.id;
          setPhraseToDelete(null);
          try {
            await deleteSavedPhrase(id);
            setSavedPhrases((prev) => prev.filter((p) => p.id !== id));
            toast("Frase eliminada.", "info");
          } catch {
            toast("No se pudo eliminar la frase guardada.", "error");
          }
        }}
        maxWidth="md"
        icon={<Trash2 size={20} strokeWidth={1.5} className="text-danger" />}
        title="Eliminar frase guardada"
        subtitle={phraseToDelete ? `¿Seguro que deseas eliminar «${phraseToDelete.title}»?` : undefined}
        confirmText="Eliminar definitivamente"
        confirmVariant="danger"
        confirmIcon={<Trash2 size={14} />}
      >
        {phraseToDelete && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl border border-line bg-raised flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl border border-line bg-card text-fg-2 flex items-center justify-center shrink-0 mt-0.5">
                <Mic size={18} strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-semibold text-fg leading-tight">{phraseToDelete.title}</h4>
                <p className="text-xs text-fg-2 mt-1 italic line-clamp-3 leading-relaxed">&ldquo;{phraseToDelete.text}&rdquo;</p>
                <span className="inline-block mt-2 text-xs px-1.5 py-0.5 rounded-md border border-line text-fg-2">
                  {voices.find((v) => v.id === phraseToDelete.voice)?.name || phraseToDelete.voice}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 flex items-start gap-2.5 text-xs text-danger">
              <AlertTriangle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Esta frase se eliminará de forma permanente de tu biblioteca personal.
              </p>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
