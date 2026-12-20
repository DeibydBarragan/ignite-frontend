import { z } from "zod";
import { protectedMusicPath } from "./social";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number; code?: string };

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

let apiUserId: string | null = null;
let apiDevMode: boolean = false;

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function setApiUserId(id: string | null): void {
  apiUserId = id;
}

export function setApiDevMode(enabled: boolean): void {
  apiDevMode = enabled;
}

export async function httpRequest<T>(
  url: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {}
): Promise<Result<T>> {
  const { timeoutMs = 8000, ...fetchOpts } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = new Headers(fetchOpts.headers);
    const isFormData =
      typeof FormData !== "undefined" && fetchOpts.body instanceof FormData;
    if (!headers.has("Content-Type") && !isFormData) {
      headers.set("Content-Type", "application/json");
    }
    const method = (fetchOpts.method ?? "GET").toUpperCase();
    if (typeof window !== "undefined" && (
      (url.startsWith("/api/sound/") && MUTATION_METHODS.has(method)) ||
      /^\/api\/sound\/guilds\/\d+\/cues$/.test(url) ||
      (url.startsWith("/api/music/guilds/") &&
        protectedMusicPath(url.slice("/api/music/".length).split("?")[0].split("/"), method)))) {
      const { getBrowserSupabase } = await import("./supabase/client");
      const { data } = await getBrowserSupabase().auth.getSession();
      if (data.session) headers.set("Authorization", "Bearer " + data.session.access_token);
    }
    if (apiUserId && MUTATION_METHODS.has(method)) {
      headers.set("X-User-Discord-Id", apiUserId);
    }
    if (apiDevMode && MUTATION_METHODS.has(method)) {
      headers.set("X-Dev-Mode", "true");
    }

    const signal = fetchOpts.signal
      ? AbortSignal.any([controller.signal, fetchOpts.signal])
      : controller.signal;
    const res = await fetch(url, { ...fetchOpts, headers, signal });
    if (res.status === 429) {
      return { ok: false, status: 429, error: "Hay demasiadas solicitudes. Espera unos segundos y vuelve a intentarlo." };
    }
    if (!res.ok) {
      // El bot responde errores como RFC 7807 (problem+json) con `code`/`detail`;
      // se mantiene `error` para el formato legacy.
      const errBody = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        detail?: string;
        title?: string;
      };
      const message = errBody.detail ?? errBody.error ?? errBody.title ?? `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: message, code: errBody.code };
    }

    // 204 / vacío: validar contra schema de void/nullable en el caller.
    const text = await res.text();
    const json: unknown = text.length === 0 ? null : (JSON.parse(text) as unknown);
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      return { ok: false, error: `Invalid API response: ${parsed.error.message}` };
    }
    return { ok: true, data: parsed.data };
  } catch (err: unknown) {
    if (fetchOpts.signal?.aborted) {
      return { ok: false, error: "Solicitud cancelada", code: "ABORTED" };
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      return { ok: false, error: "Request timed out" };
    }
    const message = err instanceof Error ? err.message : "Network error";
    return { ok: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}
