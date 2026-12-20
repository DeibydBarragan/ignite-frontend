"use client";

import { useCallback, useState } from "react";
import { useSoundboard } from "@/context/soundboard-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { EmojiPicker } from "./emoji-picker";
import { SoundScopeSelector } from "./sound-scope-selector";
import { GlassSelect } from "@/components/ui/glass-select";
import { confirmEffect, speed } from "./clip-effects";
import { YoutubeSoundPicker } from "./youtube-sound-picker";
import type { YoutubeClipSelection } from "./youtube-sound-picker";
import { LocalAudioEditor, trimLocalAudio, type LocalAudioSelection } from "./local-audio-editor";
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
  const [localSelection, setLocalSelection] = useState<LocalAudioSelection | null>(null);
  const [source, setSource] = useState<"file" | "youtube">("youtube");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clipSelection, setClipSelection] = useState<YoutubeClipSelection | null>(null);
  const handleClipSelection = useCallback((selection: YoutubeClipSelection | null) => {
    setClipSelection(selection);
    if (selection) setName((current) => current.trim() ? current : selection.title.slice(0, 60));
  }, []);
  const resetYoutubeSelection = () => {
    setClipSelection(null);
    setError(null);
  };
  const closeModal = () => {
    resetYoutubeSelection();
    setName("");
    setAudioFile(null);
    setLocalSelection(null);
    setSource("youtube");
    onClose();
  };

  const MAX_BYTES = 5 * 1024 * 1024;
  const ACCEPTED_EXTS = [".mp3", ".ogg", ".oga", ".wav", ".webm", ".m4a"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setLocalSelection(null);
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
    if (source === "youtube" && !clipSelection?.rangeValid) return;
    if (source === "file" && (!audioFile || !localSelection)) {
      setError("Selecciona un archivo y un fragmento de audio antes de guardar.");
      return;
    }

    setIsUploading(true);
    setError(null);
    let file = audioFile || undefined;
    if (source === "file" && localSelection) {
      try { file = await trimLocalAudio(localSelection, name.trim()); }
      catch { setIsUploading(false); setError("No se pudo preparar el fragmento del archivo."); return; }
    }
    if (source === "youtube" && clipSelection) {
      try {
        const { data: { session } } = await (await import("@/lib/supabase/client")).supabase.auth.getSession();
        if (!session) throw new Error("La sesión ha caducado. Vuelve a iniciar sesión.");
        const response = await fetch("/api/music/soundboard/clips/youtube/preview", {
          method: "POST", cache: "no-store",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ videoId: clipSelection.videoId, startSeconds: clipSelection.startSeconds, endSeconds: clipSelection.endSeconds, effect: clipSelection.effect }),
        });
        if (!response.ok) throw new Error("No se pudo generar el audio del fragmento. Reintenta la vista previa.");
        confirmEffect(response, clipSelection.effect);
        const blob = await response.blob();
        file = new File([blob], `${name.trim().replace(/[^\p{L}\p{N}-]+/gu, "-")}.mp3`, { type: "audio/mpeg" });
      } catch (cause) {
        setIsUploading(false);
        setError(cause instanceof Error ? cause.message : "No se pudo preparar el clip.");
        return;
      }
    }
    const ok = await addCustomSound({
      name: name.trim(),
      emoji: emoji.trim() || undefined,
      category,
      duration: source === "youtube" && clipSelection ?
        Math.min(30, (clipSelection.endSeconds - clipSelection.startSeconds) / speed(clipSelection.effect)) : undefined,
      file,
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
    setLocalSelection(null);
    closeModal();
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={closeModal}
      maxWidth="lg"
      icon={<Plus size={20} />}
      title="Añadir sonido al soundboard"
      subtitle={source === "youtube" ? "Selecciona el video y el fragmento que quieres convertir en sonido" : "Registra un nuevo efecto sonoro en la base de datos de sonidos"}
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button variant="ghost" size="sm" onPress={closeModal}>
            Cancelar
          </Button>
          <Button type="submit" form="add-sound-form" variant="solid" size="sm" isDisabled={isUploading || !name.trim() || (source === "youtube" ? !clipSelection?.videoId || !clipSelection.rangeValid : !audioFile || !localSelection)}>
            {isUploading && <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />}
            <span>{isUploading ? "Subiendo" : "Guardar sonido"}</span>
          </Button>
        </div>
      }
    >
      <div role="radiogroup" aria-label="Origen del sonido" className="mb-4 flex gap-1 rounded-lg border border-line bg-raised p-1">
        {([ ["youtube", "Desde YouTube"], ["file", "Subir archivo"] ] as const).map(([id, label]) => (
          <label key={id} className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-center text-xs font-medium focus-within:ring-2 focus-within:ring-accent ${source === id ? "bg-card text-fg" : "text-fg-2 hover:text-fg"}`}>
            <input type="radio" name="sound-source" value={id} checked={source === id} onChange={() => { setSource(id); resetYoutubeSelection(); setName(""); setAudioFile(null); setLocalSelection(null); }} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {source === "youtube" ? (
        <form id="add-sound-form" onSubmit={handleSubmit} className="space-y-4">
          <YoutubeSoundPicker onSelectionChange={handleClipSelection} />
          {clipSelection && <>
            <div>
              <label htmlFor="youtube-sound-name" className="mb-1 block text-xs font-medium text-fg-2">Nombre del sonido</label>
              <input id="youtube-sound-name" type="text" required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className="glass-input w-full px-3 py-2.5 text-sm text-fg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="mb-1 block text-xs font-medium text-fg-2">Emoji</label><EmojiPicker value={emoji} onChange={setEmoji} /></div>
              <div><label className="mb-1 block text-xs font-medium text-fg-2">Categoría</label><GlassSelect value={category} onChange={(value) => setCategory(value as SoundCategory)} options={[
                { value: "memes", label: "Memes" }, { value: "gaming", label: "Gaming" }, { value: "reactions", label: "Reacciones" }, { value: "sfx", label: "Efectos SFX" }, { value: "anime", label: "Anime" },
              ]} size="md" /></div>
            </div>
            <SoundScopeSelector scope={scope} onChange={setScope} />
          </>}
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        </form>
      ) : (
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
          <label className="text-xs font-medium text-fg-2 block mb-1">Archivo de audio</label>
          <input
            type="file"
            accept=".mp3,.ogg,.oga,.wav,.webm,.m4a,audio/*"
            onChange={handleFileChange}
            className="glass-input w-full px-3.5 py-2 text-xs text-fg-2 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-card file:text-fg hover:file:text-accent file:cursor-pointer"
          />
          <span className="text-xs text-fg-3 mt-1 block">
            {audioFile
              ? `Seleccionado: ${audioFile.name} (${(audioFile.size / 1024).toFixed(0)} KB).`
              : "Selecciona un archivo para ajustar el fragmento que sonará en Discord."}
          </span>
        </div>

        {audioFile && <LocalAudioEditor key={audioFile.name + audioFile.lastModified} file={audioFile} onChange={setLocalSelection} />}

        {error && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">{error}</p>
        )}
      </form>
      )}
    </GlassModal>
  );
}
