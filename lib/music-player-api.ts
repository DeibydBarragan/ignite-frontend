import type { ApiPlayerState, Song } from "@/types/domain";
import { httpRequest } from "@/lib/http";
import {
  controlResponseSchema, playResponseSchema, playerStateResponseSchema,
  queueActionSchema, resolvePlaylistResponseSchema, undoSchema,
} from "@/lib/schemas/music";

type ControlAction =
  | "pause" | "resume" | "toggle" | "skip" | "previous"
  | "stop" | "seek" | "volume" | "loop" | "shuffle" | "autoplay" | "filter";

export function musicUrl(path: string): string {
  return `/api/music/${path.replace(/^\/+/, "")}`;
}

export class MusicPlayerApi {
  async getPlayerState(guildId: string): Promise<ApiPlayerState | null> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/player`),
      playerStateResponseSchema,
      { method: "GET", timeoutMs: 5000 }
    );
    if (!res.ok) return null;
    return res.data;
  }

  async play(
    guildId: string,
    params: { query: string; voiceChannelId?: string; userId?: string; next?: boolean; skip?: boolean }
  ): Promise<{ success: boolean; song?: Song; playlist?: { name: string | null; count: number; omitted?: number }; unavailable?: boolean; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/play`),
      playResponseSchema,
      { method: "POST", body: JSON.stringify(params), timeoutMs: 35000 }
    );
    if (!res.ok) {
      const unavailable = res.status === undefined
        ? res.code !== "ABORTED"
        : res.status === 503 || (res.status === 502 && !res.code);
      return { success: false, unavailable, error: res.error || "El servicio del bot está desconectado o no responde" };
    }
    if (!res.data.success) {
      return { success: false, error: res.data.error || "No se pudo reproducir" };
    }
    return {
      success: true,
      song: res.data.song ?? undefined,
      playlist: res.data.playlist ?? undefined,
    };
  }

  async control(
    guildId: string,
    action: ControlAction,
    value?: string | number | boolean | null
  ): Promise<{ success: boolean; message?: string; pendingVote?: boolean; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/control`),
      controlResponseSchema,
      { method: "POST", body: JSON.stringify({ action, value }), timeoutMs: 8000 }
    );
    if (!res.ok) {
      return { success: false, error: res.error || "El servicio del bot está desconectado o no responde" };
    }
    return { success: res.data.success, pendingVote: res.data.pendingVote, message: res.data.message, error: res.data.error ?? (!res.data.success ? res.data.message : undefined) };
  }

  async resolvePlaylist(
    guildId: string,
    url: string
  ): Promise<{ success: boolean; truncated?: boolean; name?: string; kind?: string; tracks?: Song[]; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/playlist/resolve?url=${encodeURIComponent(url)}`),
      resolvePlaylistResponseSchema,
      { method: "GET" }
    );
    if (!res.ok) return { success: false };
    const tracks = res.data.tracks.length > 0 ? res.data.tracks : res.data.songs;
    if (tracks.length === 0) return { success: false };
    return { success: true, tracks, truncated: res.data.truncated, name: res.data.name, kind: res.data.kind };
  }

  async removeFromQueue(guildId: string, index: number): Promise<boolean> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/queue/${index}`),
      queueActionSchema,
      { method: "DELETE" }
    );
    return res.ok && res.data.success;
  }

  /** Elimina por identidad estable (sobrevive reordenamientos concurrentes). */
  async removeTrackFromQueue(guildId: string, trackId: string): Promise<boolean> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/queue/items/${encodeURIComponent(trackId)}`),
      queueActionSchema,
      { method: "DELETE" }
    );
    return res.ok && res.data.success;
  }

  async moveInQueue(guildId: string, from: number, to: number): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/queue/move`),
      queueActionSchema,
      { method: "POST", body: JSON.stringify({ from, to }) }
    );
    if (!res.ok) return { success: false, error: res.error };
    return { success: res.data.success, message: res.data.message, error: res.data.error };
  }

  async jumpInQueue(guildId: string, position: number): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/queue/jump`),
      queueActionSchema,
      { method: "POST", body: JSON.stringify({ position }) }
    );
    if (!res.ok) return { success: false, error: res.error };
    return { success: res.data.success, message: res.data.message, error: res.data.error };
  }

  async clearQueue(guildId: string): Promise<boolean> {
    const res = await httpRequest(
      musicUrl(`guilds/${encodeURIComponent(guildId)}/queue`),
      queueActionSchema,
      { method: "DELETE" }
    );
    return res.ok && res.data.success;
  }

  async undoClearQueue(guildId: string): Promise<{ success: boolean; restored?: number; error?: string; code?: string }> {
    const res = await httpRequest(musicUrl(`guilds/${encodeURIComponent(guildId)}/queue/undo`), undoSchema, { method: "POST" });
    if (!res.ok) return { success: false, error: res.error, code: res.code };
    return { success: res.data.success, restored: res.data.restored, error: res.data.error };
  }
}
