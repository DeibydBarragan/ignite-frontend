import {afterEach, expect, it, vi} from "vitest";
import { NextRequest } from "next/server";
import { GET, PUT, POST, DELETE } from "@/app/api/music/[...path]/route";
import { settingsSchema, protectedMusicPath, voteLabel } from "@/lib/social";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({createClient: () => ({auth:{getUser}})}));
vi.mock("@/lib/server/upstream", () => ({
  getServerSecret: () => "interno", getMusicBaseUrl: async () => "https://bot.invalid",
}));
afterEach(() => {vi.unstubAllGlobals(); vi.unstubAllEnvs();});
const user = "123456789012345678";
function request(method: "GET" | "POST" | "PUT" | "DELETE", operation: string, token = "") {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  const path = ["guilds","987654321098765432",...operation.split("/")];
  const req = new NextRequest("http://localhost/api/music/" + path.join("/"), {
    method, headers:{Authorization: token, "X-User-Discord-Id":user, "X-Ignite-Verified-Discord":user},
  });
  return ({GET, POST, PUT, DELETE})[method](req, {params:Promise.resolve({path})});
}

it("protege las rutas de control aunque el cliente afirme ser administrador", async () => {
  expect(protectedMusicPath(["guilds","1","queue","order"],"PATCH")).toBe(true);
  expect(protectedMusicPath(["guilds","1","events"],"GET")).toBe(false);
  for (const path of ["queue/balance","control","play"]) expect((await request("POST",path)).status).toBe(401);
  expect((await request("DELETE","queue")).status).toBe(401);
  expect((await request("GET","stats")).status).toBe(401);
  expect((await request("PUT","stats")).status).toBe(401);
  expect((await request("GET","Admin")).status).toBe(401);
  getUser.mockResolvedValue({data:{user:{user_metadata:{provider_id:user}}}});
  expect((await request("PUT","admin","Bearer ejemplo")).status).toBe(403);
});
it("deriva la identidad de Discord y protege la respuesta de la caché", async () => {
  const actual = "923456789012345678";
  getUser.mockResolvedValue({data:{user:{identities:[{provider:"discord",id:actual}]}}});
  const mock = vi.fn(async (_url:string, init:RequestInit) => {
    const h = new Headers(init.headers);
    expect(h.get("Authorization")).toBe("Bearer interno");
    expect(h.get("X-User-Discord-Id")).toBe(actual);
    expect(h.get("X-Ignite-Verified-Discord")).toBe(actual);
    return Response.json({ events:[] });
  });
  vi.stubGlobal("fetch",mock);
  const response = await request("GET","admin","Bearer ejemplo");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(mock).toHaveBeenCalledOnce();
});
it("acepta umbrales enteros y no muestra una votación para servicios anteriores", () => {
  const base = {enabled:true, minimum:2, percent:50, requesterSkip:true, adminSkip:true, adminBalance:false};
  expect(settingsSchema.safeParse(base).success).toBe(true);
  for (const percent of [0,1.5,101]) expect(settingsSchema.safeParse({...base,percent}).success).toBe(false);
  expect(voteLabel()).toBeUndefined();
});
