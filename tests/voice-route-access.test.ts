import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, PUT } from "@/app/api/music/[...path]/route";

const guildId = "123456789012345678";

describe("Acceso a la configuración de voz", () => {
  it("rechaza guardar ajustes sin una sesión verificada", async () => {
    const request = new NextRequest(`http://localhost/api/music/guilds/${guildId}/voice`, { method: "PUT" });
    const response = await PUT(request, { params: Promise.resolve({ path: ["guilds", guildId, "voice"] }) });
    expect(response.status).toBe(401);
  });

  it("rechaza restablecer ajustes sin una sesión verificada", async () => {
    const request = new NextRequest(`http://localhost/api/music/guilds/${guildId}/voice/reset`, { method: "POST" });
    const response = await POST(request, { params: Promise.resolve({ path: ["guilds", guildId, "voice", "reset"] }) });
    expect(response.status).toBe(401);
  });

  it("rechaza consultar la consola sin una sesión verificada", async () => {
    const request = new NextRequest(`http://localhost/api/music/guilds/${guildId}/voice/logs`, { method: "GET" });
    const response = await GET(request, { params: Promise.resolve({ path: ["guilds", guildId, "voice", "logs"] }) });
    expect(response.status).toBe(401);
  });
});
