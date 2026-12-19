"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { DiscordGuild } from "@/types/domain";
import type { AuthContextValue, AuthCoreValue, AuthVoiceStatusLike } from "@/types/auth";
import { igniteApi } from "@/lib/ignite-api";
import { publicEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { useDiscordSession } from "./use-discord-session";
import { useDiscordGuilds } from "@/hooks/use-discord-guilds";
import { useGuildStore } from "@/features/guild/guild-store";
import { usePoll } from "@/hooks/use-poll";

const AuthCoreContext = createContext<AuthCoreValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, isLoggedIn, isLoadingAuth, loginDiscord, logoutDiscord } = useDiscordSession();
  const [guilds, setGuilds] = useState<DiscordGuild[]>([]);
  const [selectedGuildId, setSelectedGuildIdState] = useState<string>(
    publicEnv.NEXT_PUBLIC_DEFAULT_GUILD_ID ?? ""
  );
  const setSelectedGuildId = useCallback((id: string) => {
    setSelectedGuildIdState(id);
    useGuildStore.getState().setSelectedGuildId(id);
  }, []);
  const [isVoiceConnected, setIsVoiceConnected] = useState(false);
  const [currentVoiceChannelId, setCurrentVoiceChannelId] = useState("");
  const [botVoiceChannel, setBotVoiceChannelState] = useState<{ id: string; name: string } | null>(null);
  const [isJoiningVoice, setIsJoiningVoice] = useState(false);
  const isBotOnline = useGuildStore((s) => s.isBotOnline);
  const setIsBotOnline = useGuildStore((s) => s.setIsBotOnline);
  const botVoiceChannelRef = useRef<{ id: string; name: string } | null>(null);

  const setBotVoiceChannel = useCallback((channel: { id: string; name: string } | null) => {
    setBotVoiceChannelState(channel);
    botVoiceChannelRef.current = channel;
  }, []);

  const applyVoiceStatus = useCallback((status: AuthVoiceStatusLike) => {
    if (status.user) {
      setIsVoiceConnected(true);
      setCurrentVoiceChannelId(status.user.id);
    } else {
      setIsVoiceConnected(false);
      setCurrentVoiceChannelId("");
    }
    setBotVoiceChannelState(status.bot);
    botVoiceChannelRef.current = status.bot;
  }, []);

  const guildDiscovery = useDiscordGuilds(user?.id, setGuilds, setSelectedGuildIdState);
  usePoll(
    async (signal) => {
      if (!isLoggedIn || !user || !selectedGuildId) return;
      const status = await igniteApi.getVoiceStatus(selectedGuildId, user.id);
      if (!signal.aborted && status) applyVoiceStatus(status);
    },
    {
      enabled: guildDiscovery.status === "connected" && isLoggedIn && Boolean(user) && Boolean(selectedGuildId),
      intervalMs: 3000,
      immediate: true,
    }
  );


  useEffect(() => {
    useGuildStore.getState().setSelectedGuildId(selectedGuildId);
  }, [selectedGuildId]);

  const selectedGuild = isLoggedIn ? guilds.find((g) => g.id === selectedGuildId) || guilds[0] || null : null;
  const currentVoiceChannel = isVoiceConnected
    ? selectedGuild?.voiceChannels.find((vc) => vc.id === currentVoiceChannelId) ||
      selectedGuild?.voiceChannels[0] ||
      null
    : null;

  const setVoiceConnection = useCallback(
    (connected: boolean, channelId?: string) => {
      if (!isLoggedIn) return;
      setIsVoiceConnected(connected);
      if (connected && channelId) {
        setCurrentVoiceChannelId(channelId);
      } else if (connected && !channelId && (selectedGuild?.voiceChannels.length || 0) > 0) {
        setCurrentVoiceChannelId(selectedGuild!.voiceChannels[0].id);
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              isVoiceConnected: connected,
              currentChannelId: connected
                ? channelId || selectedGuild?.voiceChannels[0]?.id || null
                : null,
            }
          : null
      );
    },
    [isLoggedIn, selectedGuild, setUser]
  );

  const joinVoice = useCallback(
    async (channelId?: string) => {
      if (!selectedGuildId) return false;
      setIsJoiningVoice(true);
      try {
        const targetChannelId =
          channelId ||
          currentVoiceChannelId ||
          (selectedGuild?.voiceChannels.length ? selectedGuild.voiceChannels[0].id : undefined);

        const res = await igniteApi.joinVoice(selectedGuildId, {
          channelId: targetChannelId,
          userId: user?.id,
        });

        if (res.success && res.channel) {
          setBotVoiceChannelState(res.channel);
          botVoiceChannelRef.current = res.channel;
          return true;
        }
        return false;
      } catch (err) {
        logger.error("[joinVoice] Error:", err);
        return false;
      } finally {
        setIsJoiningVoice(false);
      }
    },
    [selectedGuildId, currentVoiceChannelId, selectedGuild, user]
  );

  const leaveVoice = useCallback(async () => {
    if (!selectedGuildId) return false;
    setIsJoiningVoice(true);
    try {
      const res = await igniteApi.leaveVoice(selectedGuildId);
      if (res.success) {
        setBotVoiceChannelState(null);
        botVoiceChannelRef.current = null;
        return true;
      }
      return false;
    } catch (err) {
      logger.error("[leaveVoice] Error:", err);
      return false;
    } finally {
      setIsJoiningVoice(false);
    }
  }, [selectedGuildId]);

  const value = useMemo<AuthCoreValue>(
    () => ({
      user,
      isLoggedIn,
      isLoadingAuth,
      loginDiscord,
      logoutDiscord,
      guilds,
      guildDiscovery,
      selectedGuildId,
      selectedGuild,
      setSelectedGuildId,
      isVoiceConnected,
      currentVoiceChannel,
      botVoiceChannel,
      isBotInVoice: Boolean(botVoiceChannel),
      isJoiningVoice,
      joinVoice,
      leaveVoice,
      isBotOnline,
      setVoiceConnection,
      currentVoiceChannelId,
      setIsBotOnline,
      setIsVoiceConnected,
      setCurrentVoiceChannelId,
      setBotVoiceChannel,
      applyVoiceStatus,
      botVoiceChannelRef,
    }),
    [
      user,
      isLoggedIn,
      isLoadingAuth,
      loginDiscord,
      logoutDiscord,
      guilds,
      guildDiscovery,
      selectedGuildId,
      selectedGuild,
      isVoiceConnected,
      currentVoiceChannel,
      botVoiceChannel,
      isJoiningVoice,
      joinVoice,
      leaveVoice,
      isBotOnline,
      setVoiceConnection,
      currentVoiceChannelId,
      setSelectedGuildId,
      setIsBotOnline,
      setBotVoiceChannel,
      applyVoiceStatus,
    ]
  );

  return <AuthCoreContext.Provider value={value}>{children}</AuthCoreContext.Provider>;
}

export function useAuthCore(): AuthCoreValue {
  const ctx = useContext(AuthCoreContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

export function useAuth(): AuthContextValue {
  return useAuthCore();
}
