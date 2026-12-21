"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { usePlaylists } from "@/hooks/use-playlists";
import type { ArtistAction, CatalogView } from "../../lib/artist-catalog";
import { ArtistProfile, ArtistCollection } from "./artist-profile";
import { AlbumView } from "./album-view";

type Entry = { view: CatalogView; scroll: number; origin: HTMLElement | null };
export type Navigate = (view: CatalogView) => void;

interface Props {
  children: (hidden: boolean, onArtist: ArtistAction, open: Navigate) => ReactNode;
  playlists: ReturnType<typeof usePlaylists>;
  onSearchArtist: (name: string) => void;
}

// React desconecta la referencia al ocultar la biblioteca durante una búsqueda.
function registerCatalog(node: HTMLDivElement | null) {
  if (!node) return;
  node.id = "music-catalog-top";
  return () => node.removeAttribute("id");
}

export function CatalogNavigation({ children, playlists, onSearchArtist }: Props) {
  const [stack, setStack] = useState<Entry[]>([]);
  const restore = useRef<Entry | null>(null);
  const active = stack.at(-1)?.view;

  const open: Navigate = view => {
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setStack([...stack, { view, origin, scroll: window.scrollY }]);
  };
  const onArtist: ArtistAction = artist => {
    if (!artist.artistId) return onSearchArtist(artist.name);
    if (active?.type === "profile" && active.artist.artistId === artist.artistId) {
      document.getElementById("music-catalog-top")?.scrollIntoView({ block: "start" });
      return;
    }
    open({ type: "profile", artist: { ...artist, artistId: artist.artistId } });
  };
  const back = () => {
    restore.current = stack.at(-1) ?? null;
    setStack(stack.slice(0, -1));
  };

  useLayoutEffect(() => {
    const previous = restore.current;
    if (previous) {
      restore.current = null;
      previous.origin?.focus({ preventScroll: true });
      window.scrollTo({ top: previous.scroll, behavior: "instant" });
    } else if (stack.length) {
      const top = document.getElementById("music-catalog-top");
      top?.querySelector("button")?.focus({ preventScroll: true });
      top?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [stack]);

  return (
    <div ref={registerCatalog} className="scroll-mt-32 md:scroll-mt-24" onKeyDown={event => {
      if (event.key === "Escape" && active && !playlists.selected && !document.querySelector('[role="dialog"]')) back();
    }}>
      {active && (
        <Button onClick={back} className="mb-3"><ArrowLeft size={16} /> Volver</Button>
      )}
      <div hidden={!!active} className="space-y-4">{children(!!active, onArtist, open)}</div>
      {stack.map(({ view }, index) => {
        const hidden = index !== stack.length - 1;
        return (
          <div key={index} hidden={hidden}>
            {view.type === "profile" ? (
              <ArtistProfile hidden={hidden} artist={view.artist} open={open} onArtist={onArtist} playlists={playlists} />
            ) : view.type === "album" ? (
              <AlbumView release={view.release} onArtist={onArtist} hidden={hidden} />
            ) : (
              <ArtistCollection artist={view.artist} kind={view.kind} open={open} onArtist={onArtist} hidden={hidden} />
            )}
          </div>
        );
      })}
    </div>
  );
}
