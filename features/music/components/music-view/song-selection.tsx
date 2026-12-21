"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useFavorites } from "@/context/favorites-context";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { useGuildStore } from "@/features/guild/guild-store";
import { selectRange } from "@/lib/saved-library";
import type { Song } from "@/types/domain";
import { AddToPlaylist } from "../playlists/add-to-playlist";

export function useSongSelection(songs: Song[]) {
  const [selected, set] = useState(new Set<string>());
  const [mode, enable] = useState(false);
  const [confirm, ask] = useState(false);
  const [adding, add] = useState(false);
  const [busy, wait] = useState(false);
  const online = useGuildStore(s => s.isBotOnline);
  const { removeSongs } = useFavorites();
  const { queueMany } = useQueueActions();
  const anchor = useRef<string | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const held = useRef<string | null>(null);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  const targets = songs.filter(s => selected.has(s.id));
  function reset() {
    enable(false);
    set(new Set());
    anchor.current = undefined;
  }
  function choose(id: string, shift = false) {
    if (busy) return;
    const next = selectRange(songs, selected, id, shift ? anchor.current : undefined);
    if (!shift || !anchor.current) anchor.current = id;
    enable(true);
    set(next);
  }
  const disabled = !targets.length || busy;
  const toolbar = !mode ? (
    <Button onPress={() => enable(true)} isDisabled={!songs.length} aria-label="Seleccionar canciones"
      className="ui-tool order-2 md:order-3">
      <ListChecks size={16} /><span className="hidden lg:inline">Seleccionar</span>
    </Button>
  ) : (
    <div role="group" aria-label="Acciones de selección" className="flex w-full flex-wrap items-center gap-2 [&>button]:max-sm:min-h-11">
      <span className="mr-auto text-sm font-medium text-fg" role="status">{targets.length === 1 ? "1 seleccionada" : targets.length + " seleccionadas"}</span>
      <Button variant="ghost" isDisabled={busy} onPress={reset}>Cancelar</Button>
      <span aria-hidden="true" className="w-full border-t border-line lg:hidden" />
      <Button isDisabled={busy} onPress={() => set(targets.length === songs.length ? new Set() : new Set(songs.map(s => s.id)))}>
        {targets.length === songs.length ? "Deseleccionar todo" : "Seleccionar visibles"}
      </Button>
      <Button variant="solid" isDisabled={disabled || !online} isLoading={busy} onPress={async () => {
        wait(true);
        try {
          const queued = await queueMany(targets);
          if (queued === targets.length) reset();
          else set(new Set(targets.slice(queued).map(s => s.id)));
        } finally { wait(false); }
      }}>Encolar</Button>
      <Button isDisabled={disabled} onPress={() => add(true)}>Añadir a playlist</Button>
      <Button variant="danger-soft" isDisabled={disabled} onPress={() => ask(true)}>Quitar</Button>
      {adding && <AddToPlaylist songs={targets} close={saved => { add(false); if (saved) reset(); }} />}
      <ConfirmDialog isOpen={confirm} onClose={() => ask(false)} title="¿Quitar de favoritos?"
        subtitle={targets.length === 1 ? "Se quitará una canción de favoritos. Las playlists se conservarán."
          : `Se quitarán ${targets.length} canciones de favoritos. Las playlists se conservarán.`}
        confirmText="Quitar de favoritos" onConfirm={async () => {
          if (await removeSongs(targets)) reset();
          ask(false);
        }} />
    </div>
  );

  function wrap(song: Song, child: ReactNode) {
    const id = song.id;
    const checked = selected.has(id);
    return (
      <div key={id} data-multi-select className={`relative min-w-0 [&>article]:h-full ${mode ? "select-none" : ""}`}
        onPointerDownCapture={e => {
          held.current = null;
          touch.current = null;
          cancel();
          if (e.pointerType !== "touch" || !e.currentTarget.contains(e.target as Node)) return;
          touch.current = { x: e.clientX, y: e.clientY };
          timer.current = setTimeout(() => { held.current = id; choose(id); }, 500);
        }}
        onPointerUpCapture={cancel} onPointerCancelCapture={cancel} onPointerMoveCapture={event => {
          const start = touch.current;
          if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) cancel();
        }}
        onContextMenuCapture={e => {
          if (mode || held.current === id || (touch.current && e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === "touch")) { e.preventDefault(); e.stopPropagation(); }
        }}
        onClickCapture={e => {
          if (!e.currentTarget.contains(e.target as Node)) return;
          if (!mode && !e.ctrlKey && !e.metaKey && !e.shiftKey && held.current !== id) return;
          e.preventDefault();
          e.stopPropagation();
          if (held.current !== id) choose(id, e.shiftKey);
          held.current = null;
        }}>
        <div className="h-full [&>article]:h-full" inert={mode}>{child}</div>
        {mode && <button type="button" aria-label={"Seleccionar " + song.title} aria-pressed={checked}
          className="absolute inset-0 z-30 rounded-xl border-2 border-transparent hover:border-accent/60 aria-pressed:border-accent aria-pressed:bg-accent/10">
          <span className={`absolute top-1 left-1 grid size-6 place-items-center rounded-full border border-line ${checked ? "bg-accent text-accent-ink" : "bg-card"}`}>
            {checked && <Check size={15} />}
          </span>
        </button>}
      </div>
    );
  }
  return { toolbar, wrap, mode };
}
