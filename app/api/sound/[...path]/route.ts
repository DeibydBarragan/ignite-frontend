import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSoundBaseUrl, getServerSecret } from "@/lib/server/upstream";

async function proxy(req: NextRequest, path: string[]) {
  let base: string;
  try {
    base = getSoundBaseUrl();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server misconfigured";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  // El secreto del servicio solo se envía desde el servidor.
  let secret: string | null = null;
  try {
    secret = getServerSecret();
  } catch {
    secret = null;
  }

  if (path.some(part => !part || part === "." || part === ".." || /[\\/]/.test(part))) {
    return NextResponse.json({ error: "Ruta no válida." }, { status: 400 });
  }
  const search = new URL(req.url).search ?? "";
  const target = `${base}/api/${path.map(encodeURIComponent).join("/")}${search}`;

  const headers: Record<string, string> = {};
  if (secret) {
    headers["Authorization"] = `Bearer ${secret}`;
  }
  const isCue = path.length === 3 && path[0] === "guilds" && path[2] === "cues";
  const isWrite = req.method !== "GET" && req.method !== "HEAD";
  if (isCue || (isWrite && !(path.length === 2 && path[0] === "tts" && path[1] === "preview"))) {
    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token || !url || !key) return NextResponse.json({ error: "Inicia sesión con Discord." }, { status: 401 });
    try {
      const { data, error } = await createClient(url, key).auth.getUser(token);
      const id = data.user?.identities?.find(identity => identity.provider === "discord")?.id;
      if (error || !id || !/^\d{17,20}$/.test(id)) {
        return NextResponse.json({ error: "Cuenta de Discord no verificada." }, { status: 403 });
      }
      headers["X-User-Discord-Id"] = id;
    } catch {
      return NextResponse.json({ error: "No se pudo verificar la sesión." }, { status: 503 });
    }
  }
  const incomingContentType = req.headers.get("content-type");
  if (incomingContentType) {
    headers["Content-Type"] = incomingContentType;
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
    redirect: "manual",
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
    return NextResponse.json({ error: "Sound bot unreachable" }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  // Preview TTS devuelve audio/* — passthrough binario.
  if (contentType.includes("application/json")) {
    const data: unknown = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "private, no-store" } });
  }
  const buf = Buffer.from(await upstream.arrayBuffer());
  return new NextResponse(buf, {
    status: upstream.status,
    headers: { "Content-Type": contentType || "application/octet-stream" },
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
  const path = await resolvePath(ctx);
  if (path.length === 2 && path[0] === "tts" && path[1] === "preview") {
    try {
      const cloned = req.clone();
      const body = await cloned.json().catch(() => null);
      if (body && typeof body.text === "string" && body.text.trim().length > 0) {
        const { synthesizeEdgeTTS } = await import("@/lib/server/edge-tts");
        const buf = await synthesizeEdgeTTS({
          text: body.text,
          voice: body.voice,
          rate: body.rate,
          pitch: body.pitch,
        });
        return new NextResponse(new Uint8Array(buf), {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      }
    } catch {
      // Fallback to proxy
    }
  }
  return proxy(req, path);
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
