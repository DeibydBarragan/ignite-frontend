"use client";

import { usePagedSearch } from "@/features/music/hooks/use-paged-search";
import { discoveryApi } from "@/lib/music-discovery";
import type { Song } from "@/types/domain";
import type { SearchScope } from "@/types/music";

export { SEARCH_LIMIT } from "@/features/music/hooks/use-paged-search";

export function useLiveSearch(searchInput: string, isUrl: boolean, scope: SearchScope) {
  const enabled = !isUrl && (scope === "all" || scope === "youtube");
  return usePagedSearch<Song>(searchInput.trim(), enabled, discoveryApi.videos);
}
