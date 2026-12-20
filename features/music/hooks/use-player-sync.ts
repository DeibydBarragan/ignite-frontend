"use client";

import { useCallback, useEffect, useRef } from "react";
import { igniteApi } from "@/lib/ignite-api";
import { updateSocial } from "../stores/social-store";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { useGuildStore } from "@/features/guild/guild-store";
import { usePlayerEvents } from "@/hooks/use-player-events";
import { usePoll } from "@/hooks/use-poll";
import { useToast } from "@/components/ui/toast";
import { useLiveEvents } from "@/context/live-events-context";
import { useAuthCore } from "@/context/auth-context";

let skipTransitionSongId: string | null = null;
let autoplayTransitionSequence = 0;

function startAutoplayTransition() {
  const player = usePlayerStore.getState();
  if (player.pendingAction) return;
  player.setPendingAction("autoplay");
  const sequence = ++autoplayTransitionSequence;
  setTimeout(() => {
    if (sequence !== autoplayTransitionSequence) return;
    const current = usePlayerStore.getState();
    if (current.pendingAction === "autoplay") {
      current.setPendingAction(null);
      current.setPlayerSnapshot({ currentSong: null, isPlaying: false, currentTime: 0 });
    }
  }, 45_000);
}

function settleAutoplayTransition(isPlaying: boolean) {
  const player = usePlayerStore.getState();
  if (player.pendingAction === "autoplay" && isPlaying) {
    autoplayTransitionSequence++;
    player.setPendingAction(null);
  }
}

function settleSkipTransition(previousSongId: string | undefined, currentSongId: string, isPlaying: boolean) {
  const player = usePlayerStore.getState();
  if (player.pendingAction !== "skip") {
    skipTransitionSongId = null;
    return;
  }
  if (currentSongId !== previousSongId) skipTransitionSongId = currentSongId;
  if (isPlaying && skipTransitionSongId === currentSongId) {
    player.setPendingAction(null);
    skipTransitionSongId = null;
  }
}

function settlePlayTransition(currentSongId: string, isPlaying: boolean) {
  const player = usePlayerStore.getState();
  if (player.pendingAction === "play" && player.pendingTrackId === currentSongId && isPlaying) {
    player.setPendingAction(null);
  }
}

function settleSeekTransition(currentSongId: string, isPlaying: boolean) {
  const player = usePlayerStore.getState();
  if (player.pendingAction === "seek" && player.pendingTrackId === currentSongId && isPlaying) {
    player.setPendingAction(null);
  }
}

/**
 * Función global de reconciliación rápida para uso en handlers y mutaciones optimistas.
 */
export async function syncPlayerState(guildId?: string): Promise<void> {
  const targetGuildId = guildId || useGuildStore.getState().selectedGuildId;
  if (!targetGuildId) return;

  try {
    const state = await igniteApi.getPlayerState(targetGuildId);
    if (!state) {
      useGuildStore.getState().setIsBotOnline(false);
      return;
    }

    updateSocial(targetGuildId, state.social);
    useGuildStore.getState().setIsBotOnline(true);

    if (state.hasQueue && state.currentSong) {
      const previous = usePlayerStore.getState().currentSong;
      const previousSongId = previous?.id;
      if (state.autoplay && !state.isPlaying && previousSongId && previousSongId !== state.currentSong.id) {
        startAutoplayTransition();
      }
      usePlayerStore.getState().setPlayerSnapshot({
        currentSong: state.currentSong,
        isPlaying: state.isPlaying,
        currentTime: state.currentTime,
        volume: state.volume,
        repeatMode: state.repeatMode,
        autoplay: state.autoplay,
        activeFilter: state.filter ?? null,
      });
      settleSkipTransition(previous?.trackId ?? previousSongId, state.currentSong.trackId ?? state.currentSong.id, state.isPlaying);
      settlePlayTransition(state.currentSong.id, state.isPlaying);
      settleSeekTransition(state.currentSong.id, state.isPlaying);
      settleAutoplayTransition(state.isPlaying);
      useQueueStore.getState().setQueue(state.queue);
      useGuildStore.getState().setIsVoiceConnected(true);
      if (state.voiceChannel) {
        useGuildStore.getState().setBotVoiceChannel(state.voiceChannel);
      }
    } else if (!state.hasQueue) {
      const player = usePlayerStore.getState();
      const awaitingAutoplay = state.autoplay && player.currentSong && player.pendingAction !== "stop";
      if (awaitingAutoplay) startAutoplayTransition();
      player.setPlayerSnapshot({
        currentSong: awaitingAutoplay ? player.currentSong : null,
        isPlaying: false, currentTime: 0, autoplay: state.autoplay, activeFilter: null,
      });
      useQueueStore.getState().setQueue([]);
      if (!awaitingAutoplay) useGuildStore.getState().setBotVoiceChannel(null);
    }
  } catch {
    useGuildStore.getState().setIsBotOnline(false);
  }
}

/**
 * Hook central de sincronización reactiva con SSE, polling inteligente y reloj desacoplado.
 */
export function usePlayerSync(): { sync: () => Promise<void>; isLive: boolean } {
  const { isLoggedIn, selectedGuildId, guildDiscovery } = useAuthCore();
  const connected = isLoggedIn && guildDiscovery.status === "connected";
  const { toast } = useToast();
  const { addLiveEvent } = useLiveEvents();
  const lastNotifiedDisconnectRef = useRef<string | null>(null);

  const sync = useCallback(async () => {
    if (!isLoggedIn || !selectedGuildId) return;
    try {
      const state = await igniteApi.getPlayerState(selectedGuildId);
      if (!state) {
        useGuildStore.getState().setIsBotOnline(false);
        return;
      }
      updateSocial(selectedGuildId, state.social);
      useGuildStore.getState().setIsBotOnline(true);

      if (state.hasQueue && state.currentSong) {
        const previous = usePlayerStore.getState().currentSong;
        const previousSongId = previous?.id;
        if (state.autoplay && !state.isPlaying && previousSongId && previousSongId !== state.currentSong.id) {
          startAutoplayTransition();
        }
        usePlayerStore.getState().setPlayerSnapshot({
          currentSong: state.currentSong,
          isPlaying: state.isPlaying,
          currentTime: state.currentTime,
          volume: state.volume,
          repeatMode: state.repeatMode,
          autoplay: state.autoplay,
          activeFilter: state.filter ?? null,
        });
        settleSkipTransition(previous?.trackId ?? previousSongId, state.currentSong.trackId ?? state.currentSong.id, state.isPlaying);
        settlePlayTransition(state.currentSong.id, state.isPlaying);
        settleSeekTransition(state.currentSong.id, state.isPlaying);
        settleAutoplayTransition(state.isPlaying);
        useQueueStore.getState().setQueue(state.queue);
        useGuildStore.getState().setIsVoiceConnected(true);
        if (state.voiceChannel) {
          useGuildStore.getState().setBotVoiceChannel(state.voiceChannel);
        }

      } else if (!state.hasQueue) {
        const player = usePlayerStore.getState();
        const awaitingAutoplay = state.autoplay && player.currentSong && player.pendingAction !== "stop";
        if (awaitingAutoplay) startAutoplayTransition();
        player.setPlayerSnapshot({
          currentSong: awaitingAutoplay ? player.currentSong : null,
          isPlaying: false, currentTime: 0, autoplay: state.autoplay, activeFilter: null,
        });
        useQueueStore.getState().setQueue([]);
        if (!awaitingAutoplay) useGuildStore.getState().setBotVoiceChannel(null);
      }

      if (state.disconnectReason && lastNotifiedDisconnectRef.current !== state.disconnectReason) {
        lastNotifiedDisconnectRef.current = state.disconnectReason;
        const msg =
          state.disconnectReason === "inactivity_empty"
            ? "El bot se desconectó del canal de voz porque no quedaba nadie en la sala."
            : "El bot se desconectó por inactividad tras finalizar la música.";
        toast(msg, "info", { duration: 6000 });
        addLiveEvent({
          type: "voice_trigger",
          title: "Desconexión por inactividad",
          description: msg,
        });
      } else if (!state.disconnectReason) {
        lastNotifiedDisconnectRef.current = null;
      }
    } catch {
      useGuildStore.getState().setIsBotOnline(false);
    }
  }, [isLoggedIn, selectedGuildId, toast, addLiveEvent]);

  // SSE Stream
  const { isLive } = usePlayerEvents({
    enabled: connected,
    guildId: selectedGuildId,
    onSync: () => void sync(),
  });

  // Polling inteligente con Page Visibility API y backoff adaptativo
  usePoll(
    () => sync(),
    {
      enabled: connected && Boolean(selectedGuildId),
      intervalMs: isLive ? 15000 : 2000,
      immediate: true,
    }
  );

  // Reloj de scrubber (1 segundo) desacoplado de los componentes de renderizado (se pausa en segundo plano)
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      const { isPlaying, currentSong, pendingAction } = usePlayerStore.getState();
      if (isPlaying && currentSong && pendingAction !== "seek") {
        usePlayerStore.getState().tickSecond();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return { sync, isLive };
}
