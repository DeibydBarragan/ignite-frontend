import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/music/[...path]/route";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({createClient: () => ({auth:{getUser}})}));
vi.mock("@/lib/server/upstream", () => ({
  getServerSecret: () => "interno", getMusicBaseUrl: async () => "https://bot.invalid",
}));

const reader = "123456789012345678";
const other = "923456789012345678";
function request(auth = "") {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  const req = new NextRequest("http://localhost/api/music/playlists/shared", {
    method:"POST", headers:{Authorization: auth, "X-User-Discord-Id":other, "X-Ignite-Verified-Discord":other},
  });
  return POST(req, { params:Promise.resolve({path:["playlists","shared"]}) });
}
afterEach(() => {vi.unstubAllGlobals(); vi.unstubAllEnvs();});
it("rechaza identidad declarada en cabeceras y metadatos", async () => {
  expect((await request()).status).toBe(401);
  getUser.mockResolvedValue({ data:{user:{user_metadata:{provider_id:other}}} });
  expect((await request("Bearer prueba")).status).toBe(403);
});
it("solo reenvía la identidad vinculada a Discord sin enviar la sesión de Supabase", async () => {
  getUser.mockResolvedValue({ data:{user:{identities:[{provider:"discord",id:reader}]}} });
  const mock = vi.fn(async (_url: string, init: RequestInit) => {
    const h = new Headers(init.headers);
    expect(h.get("X-User-Discord-Id")).toBe(reader);
    expect(h.get("X-Ignite-Verified-Discord")).toBe(reader);
    expect(h.get("authorization")).toBe("Bearer interno");
    return Response.json({ tracks:[] });
  });
  vi.stubGlobal("fetch", mock);
  const response = await request("Bearer prueba");
  expect(response.status).toBe(200);
  expect(mock).toHaveBeenCalledOnce();
  expect(response.headers.get("cache-control")).toContain("no-store");
});
