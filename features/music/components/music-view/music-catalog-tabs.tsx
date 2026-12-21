"use client";

import type { KeyboardEvent } from "react";
import type { MusicSubTab } from "@/types/music";
import { House, Radio, Flame, Star, ListMusic } from "lucide-react";

export interface MusicCatalogTabsProps {
  activeTab: MusicSubTab;
  onTabChange: (tab: MusicSubTab) => void;
  favoritesCount: number;
  radioSongsCount: number;
  topSongsCount: number;
  customRadio?: boolean;
  hasActiveRadio: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const items = Array.from(event.currentTarget.querySelectorAll("button"));
  const index = items.findIndex(item => item === event.target);
  if (index < 0) return;
  const last = items.length - 1;
  const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1,
    Home: 0, End: last }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  items[next]?.focus({ preventScroll: true });
}

export function MusicCatalogTabs({
  activeTab, onTabChange, favoritesCount, radioSongsCount, topSongsCount,
  customRadio, hasActiveRadio, scrollRef,
}: MusicCatalogTabsProps) {
  const destinations = [
    { id: "home", label: "Inicio", icon: House },
    { id: "radio", label: customRadio ? "Radio" : "Radio en vivo", short: "Radio", icon: Radio,
      count: radioSongsCount || undefined },
    { id: "favorites", label: "Mis favoritos", short: "Favoritos", icon: Star, count: favoritesCount },
    { id: "top", label: "Top canciones", short: "Top", icon: Flame, count: topSongsCount || undefined },
    { id: "playlists", label: "Playlists", icon: ListMusic },
  ] as const;
  return (
    <div ref={scrollRef} role="group" aria-label="Secciones de música" onKeyDown={moveFocus}
      className="catalog-nav grid grid-cols-5 min-w-0 scroll-mt-28 sm:flex sm:flex-wrap sm:gap-2 lg:max-w-[65%]">
      {destinations.map(item => {
        const active = activeTab === item.id;
        const count = "count" in item ? item.count : undefined;
        const Icon = item.icon;
        return (
          <button key={item.id} type="button" aria-pressed={active} onClick={() => onTabChange(item.id)}
            aria-label={count === undefined ? item.label : item.label + " " + count}
            className={`glass-pill flex items-center justify-center gap-1 sm:gap-1.5 sm:px-3 sm:py-1.5 ${active ? "glass-pill-active" : "text-fg-2 hover:text-fg"}`}>
            <span className="relative">
              <Icon className="size-4 sm:size-3.5" strokeWidth={active ? 2 : 1.6}
                fill={active && item.id === "favorites" ? "currentColor" : "none"} />
              {item.id === "radio" && hasActiveRadio && <span className="led absolute -right-1 -top-0.5" aria-hidden="true" />}
            </span>
            <span className="sm:hidden">{"short" in item ? item.short : item.label}</span>
            <span className="hidden sm:inline">{item.label}</span>
            {count !== undefined && <span className="hidden sm:inline text-xs tabular-nums text-fg-2">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
