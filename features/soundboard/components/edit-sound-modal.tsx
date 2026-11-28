"use client";

import { useState } from "react";
import { useSoundboard } from "@/context/soundboard-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { EmojiPicker } from "./emoji-picker";
import { GlassSelect } from "@/components/ui/glass-select";
import { SoundScopeSelector } from "./sound-scope-selector";
import type { SoundCategory, SoundItem } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Loader2 } from "lucide-react";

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
  const { editCustomSound, deleteCustomSound } = useSoundboard();
  const [name, setName] = useState(sound?.name ?? "");
  const [emoji, setEmoji] = useState(sound?.emoji ?? "");
  const [category, setCategory] = useState<SoundCategory>("memes");
  const [scope, setScope] = useState<"mine" | "all">(() => deriveScope(sound));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sound || !name.trim() || isSaving) return;

    setIsSaving(true);
    setError(null);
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
      maxWidth="md"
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
            <Button type="submit" form="edit-sound-form" variant="solid" size="sm" isDisabled={isSaving || isDeleting}>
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

        <p className="text-xs text-fg-3">
          Para cambiar el audio, usa el icono de subir del pad (reemplaza el .mp3).
        </p>

        {error && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">{error}</p>
        )}
      </form>
    </GlassModal>
  );
}
