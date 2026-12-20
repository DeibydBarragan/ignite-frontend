import { createContext, useState, useEffect } from "react";
import type { Song } from "@/types/domain";
import { tune, type Station } from "../lib/station";
import { useRecommendations } from "./use-recommendations";
import { useRadioFeed } from "./use-radio-feed";

export const StationContext = createContext<((station: Station | null) => void) | null>(null);
const empty: Song[] = [];

export function useStation(options: Parameters<typeof useRecommendations>[0], searching: boolean) {
  const [selection, select] = useState<Station | null>(null);
  const station = options.activeTab === "radio" ? selection : null;
  const live = useRecommendations(station ? { ...options, activeTab: "home", radioSongKey: undefined } : options);
  const [result, finish] = useState<{ station: Station; songs: Song[] }>();
  const active = !!options.selectedGuildId && options.activeTab === "radio" && !searching;
  const ready = station && result?.station === station;
  useEffect(() => {
    if (!active || !station || ready) return;
    const controller = new AbortController();
    const { signal } = controller;
    void tune(station.tracks, signal).catch(() => []).then(songs => {
      if (!signal.aborted) finish({station, songs});
    });
    return () => controller.abort();
  }, [active, station, ready]);
  const loading = station ? !ready : live.isLoadingRecs;
  const seed = station ? station.tracks[0] : live.basedOnSong;
  const initial = station ? ready ? result.songs : empty : live.recSongs;
  const radio = useRadioFeed(initial, seed, active && !loading, station?.tracks);
  return {
    station, select, loading, seed, progress: radio.progress,
    songs: options.activeTab === "radio" ? radio.songs : live.recSongs,
    refresh: station ? () => select({...station}) : live.refresh,
  };
}
