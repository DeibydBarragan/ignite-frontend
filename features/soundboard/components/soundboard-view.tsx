"use client";

import { useState, useMemo, useCallback } from "react";
import { z } from "zod";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { PersonalCues } from "./personal-cues";
import { useAuth } from "@/context/auth-context";
import { useSoundboard } from "@/context/soundboard-context";
import type { SoundItem, SoundCategory } from "@/types/domain";
import { AddSoundModal } from "./add-sound-modal";
import { EditSoundModal } from "./edit-sound-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SoundPad, SoundPadSkeleton } from "./sound-pad";
import { SoundboardToolbar, type SoundScope, type SoundSort } from "./soundboard-toolbar";
import { SOUND_GRID } from "@/components/ui/grids";
import { Button } from "@/components/ui/button";
import { Volume2, Plus, Trash2 } from "lucide-react";

const favoriteIds = z.array(z.string());
export function SoundboardView() {
  const { user } = useAuth();
  return <SoundCatalog key={user?.id ?? "guest"} />;
}

function SoundCatalog() {
  const { user, selectedGuildId } = useAuth();
  const [showCues, setShowCues] = useState(false);
  const [favorites, setFavorites] = useLocalStorage<string[]>(STORAGE_KEYS.soundFavorites + (user?.id ?? "guest"), [], favoriteIds);
  const { sounds, isLoadingSounds, activeSoundId, playSound, deleteCustomSound } = useSoundboard();

  const [searchSound, setSearchSound] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | SoundCategory>("all");
  const [soundScope, setSoundScope] = useState<SoundScope>("all");
  const [sortBy, setSortBy] = useState<SoundSort>("recent");
  const [isAddSoundOpen, setIsAddSoundOpen] = useState(false);
  const [editingSound, setEditingSound] = useState<SoundItem | null>(null);
  const [deletingSound, setDeletingSound] = useState<SoundItem | null>(null);

  const isSoundMine = useCallback(
    (s: SoundItem): boolean => {
      if (!s.uploadedBy || s.uploadedBy.trim() === "" || s.uploadedBy === "null") return false;
      const uid = s.uploadedBy.trim();
      if (uid === "local-user" || uid === "750899475404292126") return true;
      if (user?.id && uid === user.id) return true;
      if (!user) return true;
      return false;
    },
    [user]
  );

  const mySounds = useMemo(() => {
    return sounds.filter(isSoundMine);
  }, [sounds, isSoundMine]);

  const publicSounds = useMemo(() => {
    return sounds.filter((s) => !isSoundMine(s));
  }, [sounds, isSoundMine]);

  const starred = useMemo(() => sounds.filter(sound => favorites.includes(sound.id)), [favorites, sounds]);
  const recent = useMemo(() => sounds.filter(sound => sound.lastPlayedAt).sort((a,b) =>
    (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0)).slice(0, 24), [sounds]);

  const scopeSounds = useMemo(() => {
    if (soundScope === "favorites") return starred;
    if (soundScope === "recent") return recent;
    if (soundScope === "mine") return mySounds;
    if (soundScope === "public") return publicSounds;
    return sounds;
  }, [soundScope, mySounds, publicSounds, sounds, starred, recent]);

  const filteredSounds = useMemo(() => {
    const list = scopeSounds.filter((s) => {
      const matchesSearch = s.name.toLowerCase().includes(searchSound.toLowerCase());
      const matchesCat = selectedCategory === "all" || s.category === selectedCategory;
      return matchesSearch && matchesCat;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "recent") {
        const timeA = a.lastPlayedAt ?? 0;
        const timeB = b.lastPlayedAt ?? 0;
        if (timeA !== timeB) return timeB - timeA;
        if ((b.playsCount ?? 0) !== (a.playsCount ?? 0)) {
          return (b.playsCount ?? 0) - (a.playsCount ?? 0);
        }
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "popular") {
        if ((b.playsCount ?? 0) !== (a.playsCount ?? 0)) {
          return (b.playsCount ?? 0) - (a.playsCount ?? 0);
        }
        return (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0);
      }
      if (sortBy === "alpha") {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });
  }, [scopeSounds, searchSound, selectedCategory, sortBy]);

  const isFilterEmpty = !searchSound && selectedCategory === "all";

  return (
    <div className="space-y-8">
      {/* ═══════════════════ PARTE 1: CATÁLOGO DE SOUNDBOARD ═══════════════════ */}
      <section className="space-y-4">
        <SoundboardToolbar
          search={searchSound}
          onSearchChange={setSearchSound}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          scope={soundScope}
          onScopeChange={setSoundScope}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onCues={() => setShowCues(true)}
          counts={{ favorites: starred.length, recent: recent.length, all: sounds.length, mine: mySounds.length, public: publicSounds.length }}
          onAddSound={() => setIsAddSoundOpen(true)}
        />

        {/* MPC Audio Sampler Grid */}
        {isLoadingSounds && sounds.length === 0 ? (
          <div className={SOUND_GRID} aria-busy="true" aria-label="Cargando sonidos">
            {Array.from({ length: 12 }).map((_, i) => (
              <SoundPadSkeleton key={i} />
            ))}
          </div>
        ) : filteredSounds.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-line bg-card">
            <Volume2 size={16} strokeWidth={1.5} className="mx-auto text-fg-3 mb-3" />
            <h4 className="text-sm font-medium text-fg">
              {soundScope === "mine" && isFilterEmpty
                ? "Aún no tienes sonidos propios"
                : soundScope === "public" && isFilterEmpty
                ? "No hay sonidos comunitarios"
                : soundScope === "favorites" && isFilterEmpty ? "Aún no tienes sonidos favoritos"
                : soundScope === "recent" && isFilterEmpty ? "Todavía no hay sonidos recientes"
                : "Sin resultados"}
            </h4>
            <p className="text-xs text-fg-2 mt-1 max-w-md mx-auto">
              {soundScope === "mine" && isFilterEmpty
                ? "Usa «Añadir sonido» con un .mp3 o edita uno existente y márcalo como «Propio»."
                : soundScope === "public" && isFilterEmpty
                ? "Los sonidos de serie o marcados como «De todos» aparecerán aquí."
                : soundScope === "favorites" && isFilterEmpty ? "Pulsa la estrella de un sonido para guardarlo aquí."
                : soundScope === "recent" && isFilterEmpty ? "Reproduce un sonido para verlo en esta lista."
                : "Prueba con otro nombre o categoría."}
            </p>
            {soundScope === "mine" && isFilterEmpty && (
              <Button variant="solid" className="mt-4" onPress={() => setIsAddSoundOpen(true)}>
                <Plus size={14} strokeWidth={1.5} />
                <span>Subir mi primer sonido</span>
              </Button>
            )}
          </div>
        ) : (
        <div className={SOUND_GRID}>
          {filteredSounds.map((snd) => (
            <SoundPad
              key={snd.id}
              sound={snd}
              isPlaying={activeSoundId === snd.id}
              isMine={isSoundMine(snd)}
              showMineBadge={soundScope === "all"}
              favorite={favorites.includes(snd.id)}
              onFavorite={() => setFavorites(list => list.includes(snd.id) ? list.filter(id => id !== snd.id) : [...list, snd.id])}
              onPlay={() => playSound(snd.id)}
              onEdit={() => setEditingSound(snd)}
              onDelete={() => setDeletingSound(snd)}
            />
          ))}
        </div>
        )}
      </section>

      {/* Modals */}
      {showCues && <PersonalCues key={selectedGuildId} guildId={selectedGuildId} sounds={sounds} onClose={() => setShowCues(false)} />}
      <AddSoundModal isOpen={isAddSoundOpen} onClose={() => setIsAddSoundOpen(false)} />
      <EditSoundModal
        key={editingSound?.id ?? "none"}
        sound={editingSound}
        onClose={() => setEditingSound(null)}
      />
      <ConfirmDialog
        isOpen={!!deletingSound}
        onClose={() => setDeletingSound(null)}
        onConfirm={async () => {
          if (!deletingSound) return;
          const ok = await deleteCustomSound(deletingSound.id);
          if (ok) setDeletingSound(null);
        }}
        maxWidth="md"
        icon={<Trash2 size={16} strokeWidth={1.5} className="text-danger" />}
        title="Eliminar sonido"
        subtitle={deletingSound ? `¿Seguro que deseas eliminar «${deletingSound.name}»?` : undefined}
        confirmText="Eliminar definitivamente"
        confirmVariant="danger"
        confirmIcon={<Trash2 size={14} />}
      >
        {deletingSound && (
          <div className="p-3.5 rounded-xl bg-raised border border-line flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-card border border-line flex items-center justify-center text-2xl shrink-0">
              {deletingSound.emoji ? deletingSound.emoji : <Volume2 size={16} strokeWidth={1.5} className="text-fg-3" />}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium text-fg truncate">
                {deletingSound.name}
              </h4>
              <div className="flex items-center gap-2 text-xs text-fg-2 mt-0.5">
                <span className="capitalize">{deletingSound.category}</span>
                <span>·</span>
                <span className="text-fg font-medium">
                  {deletingSound.uploadedBy ? "Propio" : "De todos"}
                </span>
              </div>
            </div>
          </div>
        )}
      </ConfirmDialog>

    </div>
  );
}
