"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export function useYoutubeWaveform(videoId: string, start: number, end: number, preparing: boolean) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: object; url: string | null; empty?: boolean } | null>(null);
  const query = new URLSearchParams({ id: videoId, start: String(start), end: String(end) }).toString();
  const key = useMemo(() => ({ query, attempt, preparing }), [query, attempt, preparing]);

  useEffect(() => {
    if (preparing) return;
    const controller = new AbortController();
    const { signal } = controller;
    let imageUrl: string | undefined;
    const timer = window.setTimeout(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (signal.aborted) return;
        if (!session) throw new Error("Sesión no disponible");
        const response = await fetch("/api/music/soundboard/clips/youtube/waveform?" + query, {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store",
          signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        });
        if (response.status === 204) {
          if (!signal.aborted) setResult({ key, url: null, empty: true });
          return;
        }
        if (!response.ok || !response.headers.get("content-type")?.includes("image/png")) {
          throw new Error("No se pudo cargar la onda.");
        }
        const blob = await response.blob();
        if (signal.aborted) return;
        imageUrl = URL.createObjectURL(blob);
        const image = new Image();
        image.src = imageUrl;
        await image.decode();
        if (!signal.aborted) setResult({ key, url: imageUrl });
      } catch {
        if (imageUrl) URL.revokeObjectURL(imageUrl);
        if (!signal.aborted) setResult({ key, url: null });
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [key, query, preparing]);

  const current = !preparing && result?.key === key ? result : null;
  const waveformStatus: "loading" | "empty" | "ready" | "error" = !current ? "loading" : current.empty ? "empty" : current.url ? "ready" : "error";
  return {
    waveformUrl: current?.url ?? null,
    waveformStatus,
    retry: () => setAttempt(value => value + 1),
  };
}
