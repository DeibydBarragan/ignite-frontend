import { pagingEnabled } from "@/lib/discovery-rollout";
import { z } from "zod";
import { httpRequest, type Result } from "@/lib/http";
import { musicUrl } from "@/lib/ignite-api";
import {
  albumIdSchema, albumPageSchema, artistAlbumsSchema, artistIdSchema,
  artistPageSchema, artistProfileSchema, artistSongsSchema, cursorSchema,
  playlistPageSchema, playlistSearchResultSchema, presentingSchema, songSchema, videoPageSchema,
} from "@/lib/schemas/music";

const pageOptions = z.object({
  cursor: cursorSchema.optional(),
  limit: z.number().int().min(1).max(15).default(12),
});
const searchText = z.string().trim().min(2).max(100).refine(q => !/^https?:\/\//i.test(q));
type PageOptions = z.input<typeof pageOptions> & { signal?: AbortSignal };

function invalid(): Result<never> {
  return { ok: false, code: "INVALID_PARAMETER", error: "Parámetros de búsqueda inválidos." };
}

function page<T>(
  path: string,
  schema: z.ZodType<T>,
  options: PageOptions,
  params: Record<string, string> = {},
): Promise<Result<T>> {
  const parsed = pageOptions.safeParse(options);
  if (!parsed.success) return Promise.resolve(invalid());
  const query = new URLSearchParams({ ...params, limit: String(parsed.data.limit) });
  if (parsed.data.cursor) query.set("cursor", parsed.data.cursor);
  return httpRequest(musicUrl(path + "?" + query), schema, { signal: options.signal, cache: "no-store" });
}

function search<T>(path: string, schema: z.ZodType<T>, paged: boolean) {
  return (text: string, options: PageOptions = {}) => {
    const parsed = searchText.safeParse(text);
    if (!parsed.success) return Promise.resolve(invalid());
    const params = { q: parsed.data, ...(paged ? { paged: "1" } : {}) };
    return page(path, schema, options, params);
  };
}

// Un bot anterior puede ignorar paged=1. Solo la primera respuesta admite
// ese formato. No sustituimos una continuación fallida por la página inicial.
function compatibleSearch<T>(
  path: string,
  schema: z.ZodType<{ results: T[]; nextCursor: string | null; query: string }>,
  item: z.ZodType<T>,
) {
  const legacy = z.object({
    results: z.array(item).max(15),
    nextCursor: z.never().optional(),
  });
  const first = search(path, z.union([schema, legacy]), pagingEnabled);
  const more = search(path, schema, true);
  return async (text: string, options: PageOptions = {}) => {
    if (options.cursor !== undefined) return more(text, options);
    const result = await first(text, options);
    if (!result.ok) return result;
    return { ok: true as const, data: { query: text.trim(), ...result.data, nextCursor: pagingEnabled ? result.data.nextCursor ?? null : null } };
  };
}

export const discoveryApi = {
  videos: compatibleSearch("search", videoPageSchema, songSchema),
  playlists: compatibleSearch("search/playlists", playlistPageSchema, playlistSearchResultSchema),
  artists: search("search/artists", artistPageSchema, false),

  async profile(id: string, signal?: AbortSignal) {
    if (!artistIdSchema.safeParse(id).success) return invalid();
    return httpRequest(musicUrl(`artists/${id}`), artistProfileSchema, { signal, cache: "no-store" });
  },

  async presenting(id: string, signal?: AbortSignal) {
    if (!artistIdSchema.safeParse(id).success) return invalid();
    return httpRequest(musicUrl(`artists/${id}/presenting`), presentingSchema, { signal, cache: "no-store" });
  },

  async songs(id: string, options: PageOptions = {}) {
    if (!artistIdSchema.safeParse(id).success) return invalid();
    return page(`artists/${id}/songs`, artistSongsSchema, options);
  },

  async albums(id: string, kind: "album" | "single_ep" = "album", options: PageOptions = {}) {
    if (!artistIdSchema.safeParse(id).success) return invalid();
    return page(`artists/${id}/albums`, artistAlbumsSchema, options, { kind });
  },

  async album(id: string, options: PageOptions = {}) {
    if (!albumIdSchema.safeParse(id).success) return invalid();
    return page(`albums/${id}`, albumPageSchema, options);
  },
};
