"use client";

import { useRef, useState } from "react";
import { ChevronRight, ArrowDown, ArrowUp, GripVertical, RotateCcw, ListMusic, Radio, SlidersHorizontal, Star } from "lucide-react";
import { StatisticsButton } from "../statistics/statistics-dialog";
import { useSaved } from "@/context/saved-library-context";
import { useFavorites } from "@/context/favorites-context";
import { SettingControl } from "@/components/ui/setting-controls";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { CoverImage } from "@/components/ui/cover-image";
import { defaultLayout, greeting, moveSection, sectionTitles, type HomeLayout } from "@/lib/music-home";
import type { UserPlaylist } from "@/types/domain";
import type { MusicSubTab } from "@/types/music";

function Customize({ layout, close }: { layout: HomeLayout; close: () => void }) {
  const [draft, set] = useState(layout);
  const drag = useRef<number | null>(null);
  const { setPrefs } = useSaved();
  const [over, hover] = useState<number>();
  const count = draft.filter(row => row.visible).length;
  const changed = (base: HomeLayout) => draft.some((row, i) =>
    row.id !== base[i].id || row.visible !== base[i].visible);
  const dirty = changed(layout);
  const restored = !changed(defaultLayout);
  const move = (from: number, to: number) => set(current => moveSection(current, from, to));
  const finish = () => { drag.current = null; hover(undefined); };
  return (
    <GlassModal isOpen title="Personalizar inicio" maxWidth="lg" onClose={close}
      icon={<SlidersHorizontal size={17} />}
      subtitle="Solo cambia tu inicio. Se guarda en este navegador y se intenta sincronizar con tu cuenta."
      footer={<div className="w-full space-y-3">
        {!count ? <p role="alert" className="text-sm text-danger">Deja al menos una sección visible.</p> :
          <p role="status" className="text-xs leading-relaxed text-fg-2">
            {dirty ? (restored ? "Se guardará el diseño original." : "Se guardarán la visibilidad y el orden que ves aquí.") : "Sin cambios pendientes"}
          </p>}
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Button onPress={close}>Cancelar</Button>
          <Button variant="solid" isDisabled={!count || !dirty} onPress={() => { setPrefs({ home: draft }); close(); }}>Guardar</Button>
        </div>
      </div>}>
      <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-fg-2">
        <span>Secciones visibles · <span className="tabular-nums">{count} de {draft.length}</span></span>
        <span className="w-20 text-center">Orden</span>
      </div>
      <ol aria-label="Secciones del inicio" className="divide-y divide-line">
        {draft.map(({ id, visible }, i) => (
          <li key={id} draggable onDragStart={event => {
            drag.current = i;
            event.dataTransfer.setData("text/plain", id);
          }} onDragEnd={finish}
            onDragOver={event => { if (drag.current !== null) { event.preventDefault(); hover(i); } }}
            onDrop={event => {
              event.preventDefault();
              if (drag.current !== null) move(drag.current, i);
              finish();
            }} className={"flex items-center gap-1 rounded-lg py-1.5 " + (over === i ? "bg-accent-soft" : "")}>
            <GripVertical size={16} className="mr-1 hidden shrink-0 cursor-grab text-fg-3 sm:block" />
            <SettingControl kind="checkbox" label={sectionTitles[id]} checked={visible}
              onChange={checked => set(draft.map(row => row.id === id ? { id, visible: checked } : row))} />
            <Button isIconOnly variant="ghost" aria-label={"Subir " + sectionTitles[id]} isDisabled={!i}
              onPress={() => move(i, i - 1)}><ArrowUp size={16} /></Button>
            <Button isIconOnly variant="ghost" aria-label={"Bajar " + sectionTitles[id]} isDisabled={i === draft.length - 1}
              onPress={() => move(i, i + 1)}><ArrowDown size={16} /></Button>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="min-w-36 flex-1 text-xs leading-relaxed text-fg-2">Recupera el orden y la visibilidad originales.</p>
        <Button variant="outline" isDisabled={restored} onPress={() => set(defaultLayout)}>
          <RotateCcw size={14} /> Restablecer
        </Button>
      </div>
    </GlassModal>
  );
}

interface Props {
  name: string;
  last?: UserPlaylist;
  navigate: (tab: MusicSubTab) => void;
  open: (list: UserPlaylist) => void;
  live?: string;
  online: boolean;
}

const shortcut = "group flex min-w-0 items-center gap-2 sm:gap-3 rounded-xl border border-line bg-card p-2 sm:p-3 text-left transition-colors hover:bg-accent-soft focus-visible:outline-accent";
const icon = "grid size-10 sm:size-12 shrink-0 place-items-center rounded-lg";
const label = "block truncate text-[13px] sm:text-sm font-semibold text-fg";
const detail = "mt-0.5 block truncate tabular-nums text-xs text-fg-2";

export function HomeControls({ name, last, navigate, open, live, online }: Props) {
  const { prefs, loading } = useSaved();
  const { page } = useFavorites();
  const [show, setShow] = useState(false);
  const [hello] = useState(() => greeting(new Date().getHours()));
  return (
    <header className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 text-xl font-bold tracking-tight text-fg [overflow-wrap:anywhere] sm:text-3xl">{hello}, {name}</h2>
        <StatisticsButton />
        <Button aria-label="Personalizar inicio" className="ui-tool" isDisabled={loading} onPress={() => setShow(true)}>
          <SlidersHorizontal size={14}/><span className="hidden sm:inline">Personalizar inicio</span>
        </Button>
      </div>
      <nav aria-label="Accesos rápidos" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <button type="button" className={shortcut} aria-label="Abrir mi colección" onClick={() => navigate("favorites")}>
          <span className={icon + " bg-accent-soft text-accent"}><Star size={22} className="fill-current" /></span>
          <span className="min-w-0 flex-1"><span className={label}>Mis favoritos</span>
            <span className={detail}>{page.error ? "Ver colección" : page.pending && !page.total ? "Cargando…" :
              page.total === 1 ? "1 canción" : page.total + " canciones"}</span>
          </span>
          <ChevronRight size={16} className="hidden shrink-0 text-fg-2 sm:block" />
        </button>
        <button type="button" className={shortcut + " order-last col-span-2 sm:order-none sm:col-span-1"}
          aria-label={last ? "Abrir playlist " + last.name : "Importar mi primera playlist"}
          onClick={() => last ? open(last) : navigate("playlists")}>
          {last?.cover ? <CoverImage src={last.cover} alt={last.name} sizes="48px" className={icon} /> :
            <span className={icon + " bg-raised text-fg-2"}><ListMusic size={22}/></span>}
          <span className="min-w-0 flex-1"><span className={label}>{last?.name || "Importar playlist"}</span>
            <span className={detail}>{last ? "Última playlist" : "YouTube o Spotify"}</span></span>
          <ChevronRight size={16} className="hidden shrink-0 text-fg-2 sm:block" />
        </button>
        <button type="button" className={shortcut} aria-label="Sintonizar la radio" onClick={() => navigate("radio")}>
          <span className={icon + " bg-raised text-accent"}><Radio size={24}/></span>
          <span className="min-w-0 flex-1"><span className={label}>Radio en vivo</span>
            <span className={detail}>{online ? live || "En espera" : "Sin conexión"}</span></span>
          <ChevronRight size={16} className="hidden shrink-0 text-fg-2 sm:block" />
        </button>
      </nav>
      {show && <Customize layout={prefs.home ?? defaultLayout} close={() => setShow(false)} />}
    </header>
  );
}
