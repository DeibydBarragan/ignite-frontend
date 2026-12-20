import { MusicPlayerApi, musicUrl } from "@/lib/music-player-api";
import { z } from "zod";
import type {
  ApiVoiceChannel,
  ApiVoiceStatus,
  Song,
  PlaylistSearchResult,
} from "@/types/domain";
import { httpRequest } from "@/lib/http";
import {
  guildListResponseSchema,
  recommendationsResponseSchema,
  searchResponseSchema,
  searchPlaylistsResponseSchema,
  suggestionsResponseSchema,
  topSongsResponseSchema,
  voiceChannelListResponseSchema,
  voiceStatusResponseSchema,
} from "@/lib/schemas/music";

export type {
  ApiPlayerState,
  ApiGuild,
  ApiVoiceMember,
  ApiVoiceChannel,
  ApiVoiceStatus,
  PlaylistSearchResult,
} from "@/types/domain";

const healthSchema = z.object({
  status: z.string(),
  uptime: z.number().optional(),
  bot: z.unknown().optional(),
});

export { musicUrl };

class IgniteApiClient extends MusicPlayerApi {
  /** Compat: el cliente ya no resuelve el upstream, lo hace el BFF. */
  async getBaseUrl(): Promise<string> {
    return "/api/music";
  }

  async getHealth(): Promise<{ status: string; uptime?: number; bot?: unknown } | null> {
    const res = await httpRequest(musicUrl("health"), healthSchema, { method: "GET" });
    if (!res.ok) return null;
    return res.data;
  }

  checkConnection(signal: AbortSignal) {
    return httpRequest(musicUrl("health"), healthSchema, { method: "GET", signal, timeoutMs: 6000 });
  }

  discoverGuilds(signal: AbortSignal) {
    return httpRequest(musicUrl("guilds"), guildListResponseSchema, { method: "GET", signal, timeoutMs: 8000 });
  }

  async getVoiceChannels(guildId: string, signal?: AbortSignal): Promise<ApiVoiceChannel[]> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/channels`),
      voiceChannelListResponseSchema,
      { method: "GET", signal }
    );
    if (!res.ok) return [];
    return res.data.channels;
  }

  async getVoiceStatus(guildId: string, userId?: string): Promise<ApiVoiceStatus | null> {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/voice-status${qs}`),
      voiceStatusResponseSchema,
      { method: "GET" }
    );
    if (!res.ok) return null;
    return res.data;
  }

  async joinVoice(
    guildId: string,
    options?: { channelId?: string; userId?: string }
  ): Promise<{ success: boolean; message?: string; channel?: { id: string; name: string }; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/voice/join`),
      z.object({
        success: z.boolean(),
        message: z.string().optional(),
        channel: z.object({ id: z.string(), name: z.string() }).optional(),
        error: z.string().optional(),
      }),
      {
        method: "POST",
        body: JSON.stringify(options || {}),
      }
    );
    if (!res.ok) {
      return { success: false, error: res.error || "Error al conectar al canal de voz" };
    }
    return res.data;
  }

  async leaveVoice(
    guildId: string
  ): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/voice/leave`),
      z.object({
        success: z.boolean(),
        message: z.string().optional(),
        error: z.string().optional(),
      }),
      {
        method: "POST",
      }
    );
    if (!res.ok) {
      return { success: false, error: res.error || "Error al desconectar del canal de voz" };
    }
    return res.data;
  }

  async getSuggestions(query: string, signal?: AbortSignal): Promise<string[]> {
    const q = query.trim();
    if (q.length < 2 || q.length > 100 || /^https?:\/\//i.test(q)) return [];
    const res = await httpRequest(
      musicUrl(`search/suggest?q=${encodeURIComponent(q)}`),
      suggestionsResponseSchema,
      { method: "GET", timeoutMs: 5000, signal }
    );
    if (!res.ok) return [];
    return res.data.suggestions;
  }

  async searchPlaylists(query: string, limit = 6): Promise<PlaylistSearchResult[]> {
    const q = query.trim();
    if (q.length < 2 || q.length > 100 || /^https?:\/\//i.test(q)) return [];
    const res = await httpRequest(
      musicUrl(`search/playlists?q=${encodeURIComponent(q)}&limit=${limit}`),
      searchPlaylistsResponseSchema,
      { method: "GET", timeoutMs: 8000 }
    );
    if (!res.ok) return [];
    return res.data.results;
  }

  async searchVideos(query: string, limit = 6, signal?: AbortSignal): Promise<Song[]> {
    const q = query.trim();
    if (q.length < 2 || q.length > 100 || /^https?:\/\//i.test(q)) return [];
    const res = await httpRequest(
      musicUrl(`search?q=${encodeURIComponent(q)}&limit=${limit}`),
      searchResponseSchema,
      { method: "GET", timeoutMs: 8000, signal }
    );
    if (!res.ok) return [];
    return res.data.results;
  }

  async getRecommendations(
    guildId: string,
    options?: { force?: boolean }
  ): Promise<{ success: boolean; source: "radio" | "top" | "empty"; basedOn: Song | null; songs: Song[] }> {
    const query = options?.force ? "?force=true" : "";
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/recommendations${query}`),
      recommendationsResponseSchema,
      { method: "GET" }
    );
    if (!res.ok) return { success: false, source: "empty", basedOn: null, songs: [] };
    return { success: true, source: res.data.source, basedOn: res.data.basedOn, songs: res.data.songs };
  }

  async getTopSongs(guildId: string, timeframe: "week" | "month" | "all" = "week", limit = 100): Promise<{ success: boolean; songs: Song[] }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/top-songs?timeframe=${timeframe}&limit=${limit}`),
      topSongsResponseSchema,
      { method: "GET" }
    );
    if (!res.ok) return { success: false, songs: [] };
    return { success: true, songs: res.data.songs };
  }

  async getDevMode(userId?: string): Promise<boolean> {
    const devModeSchema = z.object({
      success: z.boolean(),
      devMode: z.boolean(),
      userId: z.string().nullable().optional(),
    });
    const headers: Record<string, string> = {};
    if (userId) headers["X-User-Discord-Id"] = userId;
    const res = await httpRequest(musicUrl("user/dev-mode"), devModeSchema, {
      method: "GET",
      headers,
    });
    return res.ok && res.data.devMode;
  }

  async setDevMode(enabled: boolean, userId?: string): Promise<boolean> {
    const devModeSchema = z.object({
      success: z.boolean(),
      devMode: z.boolean(),
      userId: z.string().nullable().optional(),
    });
    const headers: Record<string, string> = {};
    if (userId) headers["X-User-Discord-Id"] = userId;
    const res = await httpRequest(musicUrl("user/dev-mode"), devModeSchema, {
      method: "POST",
      headers,
      body: JSON.stringify({ enabled, userId }),
    });
    return res.ok && res.data.devMode;
  }
}

export const igniteApi = new IgniteApiClient();
