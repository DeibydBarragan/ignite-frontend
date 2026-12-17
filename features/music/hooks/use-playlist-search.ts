"use client";

import { usePagedSearch } from "@/features/music/hooks/use-paged-search";
import { discoveryApi } from "@/lib/music-discovery";
import type { PlaylistSearchResult } from "@/types/domain";
import type { SearchScope } from "@/types/music";

export { SEARCH_LIMIT as PLAYLIST_SEARCH_LIMIT } from "@/features/music/hooks/use-paged-search";

export function usePlaylistSearch(searchInput: string, isUrl: boolean, scope: SearchScope) {
  const enabled = !isUrl && scope === "playlists";
  return usePagedSearch<PlaylistSearchResult>(searchInput.trim(), enabled, discoveryApi.playlists);
}
