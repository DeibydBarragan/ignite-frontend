import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/music/[...path]/route";
import { discoveryApi } from "@/lib/music-discovery";
import { igniteApi } from "@/lib/ignite-api";
import { invalidateMusicBaseUrlCache } from "@/lib/server/upstream";
import {
  artistProfileSchema, albumPageSchema, videoPageSchema, playlistPageSchema,
} from "@/lib/schemas/music";

vi.mock("@/lib/server/upstream", () => ({
  getServerSecret: () => "secreto-de-prueba",
  getMusicBaseUrl: async () => "https://bot.example.org",
  invalidateMusicBaseUrlCache: vi.fn(),
  BotOfflineError: class extends Error {},
}));

const artist = { artistId: "UCabcdefghijklmnopqrstuv", name: "Luna" };
const cursor = "Abcdefghijklmnopqr_-01";
const empty = { query: "Luna", results: [], nextCursor: null };
const song = {
  id: "video000001", title: "Azul", artist: "Luna", artists: [artist],
  albumArt: "https://example.org/azul.jpg", duration: 180, source: "youtube",
  url: "https://www.youtube.com/watch?v=video000001",
};
const album = { albumId: "MPREdemo0001", title: "Órbita", kind: "album", artists: [artist] };
const problem = { status: 410, code: "CURSOR_EXPIRED", detail: "Cursor caducado" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("Contratos de búsqueda y catálogo", () => {
  it("acepta el formato anterior únicamente en la primera tanda y rechaza cursores inválidos", async () => {
    const old = { query: "Luna", results: [song] };
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(Response.json(old))
      .mockResolvedValueOnce(Response.json(old))
      .mockResolvedValueOnce(Response.json({ ...old, nextCursor: "inválido" })));
    expect(await discoveryApi.videos("Luna")).toMatchObject({ ok: true, data: { nextCursor: null } });
    expect(await discoveryApi.videos("Luna", { cursor })).toMatchObject({ ok: false });
    expect(await discoveryApi.videos("Luna")).toMatchObject({ ok: false });
  });

  it("mantiene las respuestas antiguas separadas de las páginas", async () => {
    const old = { query: "Luna", results: [song] };
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(old))
      .mockResolvedValueOnce(Response.json({ ...old, nextCursor: cursor }))
      .mockResolvedValueOnce(Response.json(empty));
    vi.stubGlobal("fetch", fetchMock);
    expect(await igniteApi.searchVideos("Luna")).toMatchObject([{ id: song.id }]);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/music/search?q=Luna&limit=6");
    expect(videoPageSchema.safeParse(old).success).toBe(false);
    expect(await discoveryApi.videos(" Luna ")).toMatchObject({
      ok: true, data: { nextCursor: cursor, results: [{ artists: [artist] }] },
    });
    expect(await discoveryApi.videos("Luna", { cursor })).toEqual({ ok: true, data: empty });
    expect(fetchMock.mock.calls[2][0]).toBe("/api/music/search?q=Luna&paged=1&limit=12&cursor=" + cursor);
    expect(playlistPageSchema.safeParse({ ...old, nextCursor: null }).success).toBe(false);
  });

  it("conserva el estado de Presenting y las pistas no disponibles", async () => {
    expect(artistProfileSchema.parse({ artist })).not.toHaveProperty("presenting");
    expect(artistProfileSchema.parse({ artist, presenting: null }).presenting).toBeNull();
    const track = { position: 1, disc: 1, title: "Gris", artists: [], song: null };
    expect(albumPageSchema.parse({ album, results: [track], nextCursor: null }).results).toEqual([track]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(null)));
    expect(await discoveryApi.presenting(artist.artistId)).toEqual({ ok: true, data: null });
  });

  it("rechaza parámetros y referencias externas antes de contactar al proxy", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    for (const result of await Promise.all([
      discoveryApi.album("../albums"),
      discoveryApi.profile("https://example.org"),
      discoveryApi.playlists("Luna", { cursor: "https://example.org" }),
      discoveryApi.videos("Luna", { limit: 16 }),
      discoveryApi.artists("a"),
    ])) expect(result).toMatchObject({ ok: false, code: "INVALID_PARAMETER" });
    expect(mock).not.toHaveBeenCalled();
  });

  it("no convierte un cursor caducado en un final de lista", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(problem, { status: 410 })));
    expect(await discoveryApi.playlists("Luna", { cursor })).toMatchObject({
      ok: false, code: "CURSOR_EXPIRED", status: 410,
    });
  });

  it("propaga la cancelación desde el cliente hasta fetch", async () => {
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      })));
    const controller = new AbortController();
    const request = discoveryApi.artists("Luna", { signal: controller.signal });
    controller.abort();
    expect(await request).toMatchObject({ ok: false, code: "ABORTED" });
  });
});

describe("Proxy autenticado de música", () => {
  const path = ["search", "playlists"];
  const ctx = { params: Promise.resolve({ path }) };
  const suffix = "/search/playlists?q=Luna+%26+Sol&paged=1&limit=12&cursor=" + cursor;

  it("reenvía los parámetros, el secreto del servidor y la señal", async () => {
    const controller = new AbortController();
    const request = new NextRequest("https://panel.example.org/api/music" + suffix, {
      signal: controller.signal, headers: { authorization: "Bearer externo" },
    });
    const mock = vi.fn().mockResolvedValue(Response.json(empty));
    vi.stubGlobal("fetch", mock);
    expect(await (await GET(request, ctx)).json()).toEqual(empty);
    expect(mock).toHaveBeenCalledWith("https://bot.example.org/api/v1" + suffix, expect.objectContaining({
      headers: { Authorization: "Bearer secreto-de-prueba" }, signal: request.signal,
    }));
    controller.abort();
    expect(mock.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it.each([410, 502, 504])("conserva los problemas HTTP %i del proveedor", async (status) => {
    const body = status === 410 ? problem : { status, code: "PROVIDER_ERROR" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, {
      status, headers: { "Content-Type": "application/problem+json" },
    })));
    const response = await GET(new NextRequest("https://panel.example.org/api/music" + suffix), ctx);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
    expect(invalidateMusicBaseUrlCache).not.toHaveBeenCalled();
  });

  it("sigue detectando una caída real del túnel", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Bad Gateway", { status: 502 })));
    const response = await GET(new NextRequest("https://panel.example.org/api/music" + suffix), ctx);
    expect(response.status).toBe(503);
    expect(invalidateMusicBaseUrlCache).toHaveBeenCalledOnce();
  });
});
