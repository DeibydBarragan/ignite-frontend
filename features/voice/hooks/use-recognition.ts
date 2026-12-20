"use client";

import { useEffect, useState } from "react";
import { fetchRecognition, recognitionSchema, type Recognition } from "../services/voice-service";

export function useRecognition(guildId: string, active: boolean) {
  const [state, setState] = useState<Recognition | "unknown" | "loading">("loading");

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    let pending: AbortController | undefined;
    let disposed = false;

    function schedule(delay: number) {
      clearTimeout(timer);
      if (!document.hidden && !disposed) timer = setTimeout(refresh, delay);
    }

    async function refresh() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      const result = await fetchRecognition(guildId, controller.signal);
      if (controller.signal.aborted || disposed) return;
      setState(result.ok ? result.data.state : "unknown");
      schedule(result.ok ? 2000 : 12000);
    }

    function change(event: Event) {
      const detail = (event as CustomEvent<{ guildId: string; data: string }>).detail;
      if (detail?.guildId !== guildId || document.hidden) return;
      try {
        const parsed = recognitionSchema.safeParse(JSON.parse(detail.data));
        if (!parsed.success) return;
        pending?.abort();
        setState(parsed.data.state);
        schedule(3000);
      } catch {
        // Una trama incompleta se recupera con la siguiente consulta.
      }
    }

    function visibility() {
      pending?.abort();
      clearTimeout(timer);
      if (!document.hidden) void refresh();
    }

    window.addEventListener("ignite:recognition", change);
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => {
      disposed = true;
      pending?.abort();
      clearTimeout(timer);
      window.removeEventListener("ignite:recognition", change);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [guildId, active]);

  return state;
}
