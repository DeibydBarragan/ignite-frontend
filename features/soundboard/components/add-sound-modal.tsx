"use client";

import { useState } from "react";
import { useSoundboard } from "@/context/soundboard-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { EmojiPicker } from "./emoji-picker";
import { SoundScopeSelector } from "./sound-scope-selector";
import { GlassSelect } from "@/components/ui/glass-select";
import type { SoundCategory } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";

export function AddSoundModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { addCustomSound } = useSoundboard();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🔔");
  const [category, setCategory] = useState<SoundCategory>("memes");
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAX_BYTES = 5 * 1024 * 1024;
  const ACCEPTED_EXTS = [".mp3", ".ogg", ".oga", ".wav", ".webm", ".m4a"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setAudioFile(null);
      return;
    }
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!ACCEPTED_EXTS.includes(ext)) {
      setError("Formato no soportado. Usa mp3, ogg, wav, webm o m4a.");
      setAudioFile(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("El archivo supera el límite de 5 MB.");
      setAudioFile(null);
      return;
    }
    setAudioFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isUploading) return;

    setIsUploading(true);
    setError(null);
    const ok = await addCustomSound({
      name: name.trim(),
      emoji: emoji.trim() || undefined,
      category,
      file: audioFile || undefined,
      scope,
    });
    setIsUploading(false);

    if (!ok) {
      setError("No se pudo guardar el sonido. Revisa la conexión con el bot e inténtalo de nuevo.");
      return;
    }

    setName("");
    setEmoji("🔔");
    setAudioFile(null);
    onClose();
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      icon={<Plus size={20} />}
      title="Añadir sonido al soundboard"
      subtitle="Registra un nuevo efecto sonoro en la base de datos de sonidos"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button variant="ghost" size="sm" onPress={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="add-sound-form" variant="solid" size="sm" isDisabled={isUploading}>
            {isUploading && <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />}
            <span>{isUploading ? "Subiendo" : "Guardar sonido"}</span>
          </Button>
        </div>
      }
    >
      <form id="add-sound-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-medium text-fg-2 block mb-1">Nombre del sonido</label>
          <input
            type="text"
            required
            placeholder="Ej. Victory Fanfare, Bruh Sound, Oof"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="glass-input w-full px-3.5 py-2.5 text-xs text-fg placeholder:text-fg-3"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 items-start">
          <div>
            <div className="flex items-center justify-between mb-1 h-5">
              <label className="text-xs font-medium text-fg-2">Emoji</label>
              <span className="text-xs text-fg-3">Opcional</span>
            </div>
            <EmojiPicker value={emoji} onChange={setEmoji} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1 h-5">
              <label className="text-xs font-medium text-fg-2">Categoría</label>
            </div>
            <GlassSelect
              value={category}
              onChange={(val) => setCategory(val as SoundCategory)}
              options={[
                { value: "memes", label: "Memes" },
                { value: "gaming", label: "Gaming" },
                { value: "reactions", label: "Reacciones" },
                { value: "sfx", label: "Efectos SFX" },
                { value: "anime", label: "Anime" },
              ]}
              size="md"
            />
          </div>
        </div>

        <SoundScopeSelector scope={scope} onChange={setScope} />

        <div>
          <label className="text-xs font-medium text-fg-2 block mb-1">Archivo de audio (opcional)</label>
          <input
            type="file"
            accept=".mp3,.ogg,.oga,.wav,.webm,.m4a,audio/*"
            onChange={handleFileChange}
            className="glass-input w-full px-3.5 py-2 text-xs text-fg-2 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-card file:text-fg hover:file:text-accent file:cursor-pointer"
          />
          <span className="text-xs text-fg-3 mt-1 block">
            {audioFile
              ? `Seleccionado: ${audioFile.name} (${(audioFile.size / 1024).toFixed(0)} KB). Sonará en Discord.`
              : "Sin archivo solo sonará en tu navegador (preview). Con .mp3 sonará en el canal de voz."}
          </span>
        </div>

        {error && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">{error}</p>
        )}
      </form>
    </GlassModal>
  );
}
