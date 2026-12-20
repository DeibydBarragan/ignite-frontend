import { protectedMusicPath } from "@/lib/social";
import { NextRequest, NextResponse } from "next/server";
import {
  getMusicBaseUrl,
  getServerSecret,
  BotOfflineError,
  invalidateMusicBaseUrlCache,
} from "@/lib/server/upstream";
import { createClient } from "@supabase/supabase-js";
import { resolveDiscordId } from "@/lib/discord-profile";

async function proxy(req: NextRequest, path: string[]) {
  let verifiedReader: string | null = null;
  if (path.some(part => !part || part === "." || part === ".." || /[\\/]/.test(part))) {
    return NextResponse.json({ error: "Ruta no válida." }, {status: 400});
  }
  if (protectedMusicPath(path, req.method) || (path.length === 2 && path[0] === "playlists" && path[1] === "shared")) {
    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token || !url || !key) return NextResponse.json({ error: "Inicia sesión con Discord." }, { status: 401 });
    try {
      const { data, error } = await createClient(url, key).auth.getUser(token);
      // No aceptar metadatos editables ni el identificador enviado por el navegador.
      const reader = data.user?.identities?.find(identity => identity.provider === "discord")?.id;
      if (error || !reader || !/^\d{17,20}$/.test(reader)) {
        return NextResponse.json({ error: "No se pudo verificar tu cuenta de Discord." }, { status: 403 });
      }
      verifiedReader = reader;
    } catch {
      return NextResponse.json({ error: "No se pudo verificar la sesión." }, { status: 503 });
    }
  }
  const isProtectedVoiceRoute = path[0] === "guilds" && path[2] === "voice" && (
    (path.length === 3 && req.method === "PUT") ||
    (path[3] === "reset" && req.method === "POST") ||
    (path[3] === "logs" && (req.method === "GET" || req.method === "DELETE"))
  );
  let verifiedVoiceUserId: string | null = null;
  if (isProtectedVoiceRoute) {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token) return NextResponse.json({ error: "Inicia sesión para gestionar los comandos de voz." }, { status: 401 });
    if (!url || !key) return NextResponse.json({ error: "Autenticación no configurada." }, { status: 503 });
    try {
      const { data, error } = await createClient(url, key).auth.getUser(token);
      if (error || !data.user) return NextResponse.json({ error: "La sesión ha caducado." }, { status: 401 });
      verifiedVoiceUserId = resolveDiscordId(data.user);
      const developerIds = (process.env.DEV_USER_IDS || process.env.NEXT_PUBLIC_DEV_USER_IDS || "472144161357824000")
        .split(",").map((id) => id.trim()).filter(Boolean);
      if (!verifiedVoiceUserId || !developerIds.includes(verifiedVoiceUserId)) {
        return NextResponse.json({ error: "Solo el desarrollador puede gestionar los comandos de voz." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "No se pudo verificar la sesión." }, { status: 503 });
    }
  }
  let verifiedClipUserId: string | null = null;
  if (path[0] === "soundboard" && path[1] === "clips") {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token) return NextResponse.json({ error: "Inicia sesión para crear un clip." }, { status: 401 });
    if (!url || !key) return NextResponse.json({ error: "Autenticación no configurada." }, { status: 503 });
    try {
      const { data, error } = await createClient(url, key).auth.getUser(token);
      if (error || !data.user) return NextResponse.json({ error: "La sesión ha caducado." }, { status: 401 });
      verifiedClipUserId = resolveDiscordId(data.user);
      if (!/^\d{17,20}$/.test(verifiedClipUserId)) {
        return NextResponse.json({ error: "La cuenta no tiene un usuario de Discord válido." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "No se pudo verificar la sesión." }, { status: 503 });
    }
  }
  let secret: string;
  try {
    secret = getServerSecret();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server misconfigured";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  let base: string;
  try {
    base = await getMusicBaseUrl();
  } catch (err: unknown) {
    if (err instanceof BotOfflineError) {
      if (path.length === 1 && path[0] === "health") {
        return NextResponse.json(
          { status: "offline", code: "BOT_OFFLINE", error: err.message },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message = err instanceof Error ? err.message : "Server misconfigured";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const search = new URL(req.url).search ?? "";
  const target = `${base}/api/v1/${path.map(encodeURIComponent).join("/")}${search}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${secret}`,
  };
  const incomingContentType = req.headers.get("content-type");
  if (incomingContentType) {
    headers["Content-Type"] = incomingContentType;
  }
  // Identidad del usuario autenticado (la exige el bot en POST/PUT/PATCH/DELETE).
  if (verifiedReader) headers["X-Ignite-Verified-Discord"] = verifiedReader;
  const discordUserId = verifiedReader ?? verifiedVoiceUserId ?? verifiedClipUserId ?? req.headers.get("x-user-discord-id");
  if (discordUserId) {
    headers["X-User-Discord-Id"] = discordUserId;
  }
  const devMode = req.headers.get("x-dev-mode");
  if (devMode) {
    headers["X-Dev-Mode"] = devMode;
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
    redirect: "manual",
    // Cierra el upstream (p. ej. el stream SSE) cuando el cliente se desconecta.
    signal: req.signal,
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    const buf = await req.arrayBuffer().catch(() => null);
    if (buf && buf.byteLength > 0) {
      init.body = Buffer.from(buf);
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch {
    if (!req.signal.aborted) invalidateMusicBaseUrlCache();
    return NextResponse.json({ error: "Music bot unreachable", code: base.includes(".trycloudflare.com") ? "TUNNEL_DOWN" : "UNREACHABLE" }, { status: 502 });
  }

  // Un fallo del proveedor de música no implica que el túnel esté caído.
  const isDiscovery = ["search", "artists", "albums", "playlists"].includes(path[0]);
  const isPlay = path.length === 3 && path[0] === "guilds" && path[2] === "play";
  const isProblem = upstream.headers.get("content-type")?.includes("application/problem+json");
  if ((isDiscovery || isPlay) && isProblem && [502, 504].includes(upstream.status)) {
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "application/problem+json" },
    });
  }

  const isTunnelError =
    upstream.status === 502 ||
    upstream.status === 503 ||
    upstream.status === 504 ||
    (upstream.status >= 520 && upstream.status <= 530);

  if (isTunnelError) {
    invalidateMusicBaseUrlCache();
    if (path.length === 1 && path[0] === "health") {
      return NextResponse.json(
        { status: "offline", code: upstream.status >= 520 || base.includes(".trycloudflare.com") ? "TUNNEL_DOWN" : "UNREACHABLE", error: "Music bot is offline" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Music bot is currently offline or tunnel is unreachable", status: "offline" },
      { status: 503 }
    );
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (contentType.includes("text/event-stream")) {
    if (!upstream.body) {
      return new NextResponse(null, { status: upstream.status });
    }
    // Passthrough sin buffering: el server requiere stream, no arrayBuffer.
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  }
  if (contentType.includes("application/json")) {
    const data: unknown = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const buf = Buffer.from(await upstream.arrayBuffer());
  return new NextResponse(buf, {
    status: upstream.status,
    headers: { "Content-Type": contentType || "application/octet-stream",
      ...(upstream.headers.has("x-ignite-clip-effect") ? { "X-Ignite-Clip-Effect": upstream.headers.get("x-ignite-clip-effect")! } : {}),
    },
  });
}

type Ctx = { params: Promise<{ path: string[] }> };

async function resolvePath(ctx: Ctx): Promise<string[]> {
  const p = await ctx.params;
  return p.path ?? [];
}

export async function GET(req: NextRequest, ctx: Ctx) {
  return proxy(req, await resolvePath(ctx));
}

export async function POST(req: NextRequest, ctx: Ctx) {
  return proxy(req, await resolvePath(ctx));
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  return proxy(req, await resolvePath(ctx));
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return proxy(req, await resolvePath(ctx));
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  return proxy(req, await resolvePath(ctx));
}
