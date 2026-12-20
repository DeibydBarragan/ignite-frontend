import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, PUT } from "@/app/api/sound/[...path]/route";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getUser } }) }));
vi.mock("@/lib/server/upstream", () => ({
  getSoundBaseUrl: () => "https://sound.example.org", getServerSecret: () => "prueba-interna",
}));

const path = ["guilds", "222222222222222222", "cues"];
const ctx = { params: Promise.resolve({ path }) };
const url = "https://panel.example.org/api/sound/" + path.join("/");
const headers = { authorization: "Bearer sesion", "X-User-Discord-Id": "123456789012345678" };

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://auth.example.org");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "prueba");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: true })));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("rechaza una petición anónima y los metadatos editables", async () => {
  expect((await GET(new NextRequest(url), ctx)).status).toBe(401);
  getUser.mockResolvedValue({ data: { user: { user_metadata: { sub: "123456789012345678" } } } });
  expect((await GET(new NextRequest(url, { headers }), ctx)).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

it("inyecta solo la identidad verificada y evita guardar preferencias privadas en caché", async () => {
  const id = "987654321012345678";
  getUser.mockResolvedValue({ data: { user: { identities: [{ provider: "discord", id }] } } });
  const response = await PUT(new NextRequest(url, { headers, method: "PUT", body: "{}" }), ctx);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(fetch).toHaveBeenCalledWith("https://sound.example.org/api/" + path.join("/"), expect.objectContaining({
    headers: expect.objectContaining({ "X-User-Discord-Id": id, Authorization: "Bearer prueba-interna" }),
  }));
});
