"use client";

import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { DiscordGuild } from "@/types/domain";
import type { ConnectionState } from "@/types/auth";
import { useGuildStore } from "@/features/guild/guild-store";
import { igniteApi } from "@/lib/ignite-api";

export function useDiscordGuilds(
  uid: string | undefined,
  setGuilds: Dispatch<SetStateAction<DiscordGuild[]>>,
  setSelectedGuildId: Dispatch<SetStateAction<string>>
) {
  const [status, setStatus] = useState<ConnectionState>("connecting");
  const [generation, setGeneration] = useState(0);
  const retry = useCallback(() => {
    setStatus("retrying");
    setGeneration(n => n + 1);
  }, []);

  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 2000;
    let ready = false;
    let lastUptime: number | undefined;

    function unavailable(reason: ConnectionState) {
      ready = false;
      setStatus(reason);
      useGuildStore.getState().setIsBotOnline(false);
      timer = setTimeout(check, delay);
      delay = Math.min(delay * 2, 30000);
    }

    async function channels(id: string) {
      const rows = await igniteApi.getVoiceChannels(id, signal).catch(() => null);
      if (signal.aborted || !rows) return;
      const voiceChannels = rows.map(({ id, name, userCount, bitrate }) => ({ id, name, userCount, bitrate }));
      setGuilds(current => current.map(g => g.id === id ? { ...g, voiceChannels } : g));
    }

    async function check() {
      const health = await igniteApi.checkConnection(signal);
      if (signal.aborted) return;
      if (!health.ok) {
        unavailable(health.code === "TUNNEL_DOWN" ? "tunnel" : health.code === "BOT_OFFLINE" ? "offline" : "unknown");
        return;
      }
      if (health.data.status === "offline") return unavailable("offline");
      const uptime = health.data.uptime;
      if (lastUptime !== undefined && uptime !== undefined && uptime < lastUptime) ready = false;
      lastUptime = uptime;
      if (!ready || !useGuildStore.getState().isBotOnline) {
        const result = await igniteApi.discoverGuilds(signal);
        if (signal.aborted) return;
        if (!result.ok) return unavailable("unknown");
        if (!result.data.guilds.length) return unavailable("empty");
        const guilds: DiscordGuild[] = result.data.guilds.map(g => ({
          ...g, icon: g.icon || "https://cdn.discordapp.com/embed/avatars/0.png",
          botPresent: true, voiceChannels: [],
        }));
        setGuilds(guilds);
        setSelectedGuildId(prev => guilds.some(g => g.id === prev) ? prev : guilds[0].id);
        for (const { id } of guilds) void channels(id);
        ready = true;
      }
      setStatus("connected");
      useGuildStore.getState().setIsBotOnline(true);
      delay = 2000;
      timer = setTimeout(check, 15000);
    }
    void check();
    window.addEventListener("online", retry);
    return () => {
      window.removeEventListener("online", retry);
      controller.abort();
      clearTimeout(timer);
    };
  }, [uid, generation, setGuilds, setSelectedGuildId, retry]);

  return useMemo(() => ({ status, retry }), [status, retry]);
}
