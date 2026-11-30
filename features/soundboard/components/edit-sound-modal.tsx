"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSoundboard } from "@/context/soundboard-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { EmojiPicker } from "./emoji-picker";
import { GlassSelect } from "@/components/ui/glass-select";
import { SoundScopeSelector } from "./sound-scope-selector";
import type { SoundCategory, SoundItem } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import { AudioEditorSkeleton, LocalAudioEditor, trimLocalAudio, type LocalAudioSelection } from "./local-audio-editor";
import { YoutubeSoundPicker, type YoutubeClipSelection } from "./youtube-sound-picker";

function deriveScope(sound: SoundItem | null): "mine" | "all" {
  if (!sound) return "all";
  const isMine = Boolean(
    sound.uploadedBy &&
    sound.uploadedBy.trim() !== "" &&
    sound.uploadedBy !== "null"
  );
  return isMine ? "mine" : "all";
}

export function EditSoundModal({
  sound,
  onClose,
}: {
  sound: SoundItem | null;
  onClose: () => void;
}) {
  const { editCustomSound, deleteCustomSound, attachSoundAudio } = useSoundboard();
  const [name, setName] = useState(sound?.name ?? "");
  const [emoji, setEmoji] = useState(sound?.emoji ?? "");
  const [category, setCategory] = useState<SoundCategory>(sound?.category ?? "memes");
  const [scope, setScope] = useState<"mine" | "all">(() => deriveScope(sound));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [selection, setSelection] = useState<LocalAudioSelection | null>(null);
  const [audioDirty, setAudioDirty] = useState(false);
  const [source, setSource] = useState<"file" | "youtube">("file");
  const [youtubeSelection, setYoutubeSelection] = useState<YoutubeClipSelection | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(Boolean(sound?.hasFile));
  const loadController = useRef<AbortController | null>(null);
  const handleSelection = useCallback((value: LocalAudioSelection | null) => setSelection(value), []);
  const markAudioDirty = useCallback(() => setAudioDirty(true), []);
  const handleYoutubeSelection = useCallback((value: YoutubeClipSelection | null) => setYoutubeSelection(value), []);

  useEffect(() => {
    if (!sound?.hasFile) return;
    const controller = new AbortController();
    loadController.current = controller;
    void (async () => {
      try {
        const response = await fetch(`/api/sound/sounds/${encodeURIComponent(sound.id)}/preview?format=wav`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("No se pudo cargar el audio actual.");
        const blob = await response.blob();
        if (!blob.size || (!blob.type.startsWith("audio/") && blob.type !== "application/octet-stream")) throw new Error("La vista previa no contiene un archivo de audio válido.");
        if (controller.signal.aborted) return;
        setAudioFile(new File([blob], `${sound.id}.wav`, { type: "audio/wav" }));
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? `${cause.message} Puedes seleccionar otro archivo.` : "No se pudo cargar el audio actual. Puedes seleccionar otro archivo.");
      } finally {
        if (!controller.signal.aborted) setLoadingAudio(false);
      }
    })();
    return () => { controller.abort(); if (loadController.current === controller) loadController.current = null; };
  }, [sound?.id, sound?.hasFile]);

  const changeFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (![".mp3", ".ogg", ".oga", ".wav", ".webm", ".m4a"].includes(ext) || file.size > 5 * 1024 * 1024 || file.size === 0) {
      setError("Selecciona un audio mp3, ogg, wav, webm o m4a de hasta 5 MB.");
      event.target.value = "";
      return;
    }
    setError(null);
    loadController.current?.abort();
    setLoadingAudio(false);
    setSelection(null);
    setAudioDirty(true);
    setAudioFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sound || !name.trim() || isSaving) return;

    setIsSaving(true);
    setError(null);
    if (source === "youtube" && youtubeSelection) {
      if (!youtubeSelection.rangeValid) { setIsSaving(false); return; }
      try {
        const { data: { session } } = await (await import("@/lib/supabase/client")).supabase.auth.getSession();
        if (!session) throw new Error("La sesión ha caducado.");
        const response = await fetch("/api/music/soundboard/clips/youtube/preview", {
          method: "POST", cache: "no-store",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ videoId: youtubeSelection.videoId, startSeconds: youtubeSelection.startSeconds, endSeconds: youtubeSelection.endSeconds }),
        });
        if (!response.ok) throw new Error("No se pudo preparar el fragmento de YouTube.");
        const clip = new File([await response.blob()], `${sound.id}.mp3`, { type: "audio/mpeg" });
        if (!await attachSoundAudio(sound.id, clip)) throw new Error("No se pudo reemplazar el audio.");
      } catch (cause) { setIsSaving(false); setError(cause instanceof Error ? cause.message : "No se pudo preparar el audio."); return; }
    } else if (source === "file" && audioDirty) {
      if (!selection) { setIsSaving(false); setError("Espera a que se prepare el audio y selecciona el fragmento."); return; }
      try {
        const clip = await trimLocalAudio(selection, name.trim());
        if (!await attachSoundAudio(sound.id, clip)) { setIsSaving(false); setError("No se pudo guardar el fragmento de audio."); return; }
      } catch { setIsSaving(false); setError("No se pudo preparar el fragmento de audio."); return; }
    }
    const ok = await editCustomSound(sound.id, {
      name: name.trim(),
      emoji: emoji.trim() || undefined,
      category,
      scope,
    });
    setIsSaving(false);

    if (!ok) {
      setError("No se pudo guardar los cambios. Revisa la conexión con el bot e inténtalo de nuevo.");
      return;
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!sound || isDeleting) return;
    setIsDeleting(true);
    setError(null);
    try {
      const ok = await deleteCustomSound(sound.id);
      setIsDeleting(false);
      if (ok) {
        onClose();
      } else {
        setError("No se pudo eliminar el sonido.");
      }
    } catch {
      setIsDeleting(false);
      setError("Error al intentar eliminar el sonido.");
    }
  };

  return (
    <GlassModal
      isOpen={!!sound}
      onClose={onClose}
      maxWidth="lg"
      icon={<Pencil size={20} />}
      title="Editar sonido"
      subtitle={sound ? `«${sound.name}». Cambios en el catálogo de sonidos` : undefined}
      footer={
        <div className="flex items-center justify-between w-full">
          <div>
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="danger-soft" isDisabled={isDeleting} onPress={handleDelete}>
                  {isDeleting ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" /> : <Trash2 size={14} strokeWidth={1.5} />}
                  <span>{isDeleting ? "Eliminando" : "¿Confirmar borrar?"}</span>
                </Button>
                <Button size="sm" variant="ghost" isDisabled={isDeleting} onPress={() => setConfirmDelete(false)}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" onPress={() => setConfirmDelete(true)}>
                <Trash2 size={14} strokeWidth={1.5} className="text-danger" />
                <span>Eliminar sonido</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onPress={onClose} isDisabled={isSaving || isDeleting}>
              Cancelar
            </Button>
            <Button type="submit" form="edit-sound-form" variant="solid" size="sm" isDisabled={isSaving || isDeleting || (source === "file" && audioDirty && !selection) || (source === "youtube" && !!youtubeSelection && !youtubeSelection.rangeValid)}>
              {isSaving && <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />}
              <span>{isSaving ? "Guardando" : "Guardar cambios"}</span>
            </Button>
          </div>
        </div>
      }
    >
      <form id="edit-sound-form" onSubmit={handleSubmit} className="space-y-4">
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

        <div className="border-t border-line pt-4">
          <p className="mb-2 text-xs font-medium text-fg-2">Audio del sonido</p>
          <div role="radiogroup" aria-label="Origen del audio" className="mb-4 flex gap-1 rounded-lg border border-line bg-raised p-1">
            {([["youtube", "Desde YouTube"], ["file", "Subir archivo"]] as const).map(([id, label]) => <label key={id} className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-center text-xs font-medium focus-within:ring-2 focus-within:ring-accent ${source === id ? "bg-card text-fg" : "text-fg-2 hover:text-fg"}`}><input type="radio" name="edit-sound-source" value={id} checked={source === id} onChange={() => setSource(id)} className="sr-only" />{label}</label>)}
          </div>
          {!sound?.hasFile && <p className="mb-3 text-xs text-fg-2">Este sonido predefinido no tiene un archivo de audio. Elige un video de YouTube o sube un archivo para añadirlo y editar su fragmento.</p>}
          {source === "youtube" ? <YoutubeSoundPicker onSelectionChange={handleYoutubeSelection} /> : <>
            <label htmlFor="edit-sound-audio" className="mb-1 block text-xs font-medium text-fg-2">{sound?.hasFile ? "Reemplazar archivo de audio" : "Añadir archivo de audio"}</label>
            <input id="edit-sound-audio" type="file" accept=".mp3,.ogg,.oga,.wav,.webm,.m4a,audio/*" onChange={changeFile} className="glass-input w-full px-3 py-2 text-xs text-fg-2 file:mr-3 file:rounded-md file:border-0 file:bg-card file:px-3 file:py-1 file:text-xs file:text-fg" />
            {loadingAudio && !audioFile && <AudioEditorSkeleton />}
            {audioFile && <LocalAudioEditor key={audioFile.name + audioFile.lastModified} file={audioFile} onChange={handleSelection} onEdited={markAudioDirty} />}
          </>}
        </div>

        {error && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">{error}</p>
        )}
      </form>
    </GlassModal>
  );
}
