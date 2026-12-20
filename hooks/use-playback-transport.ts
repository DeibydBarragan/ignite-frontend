"use client";

import { useCallback } from "react";
import { useAuthCore } from "@/context/auth-context";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { useLiveEvents } from "@/context/live-events-context";
import { useToast } from "@/components/ui/toast";
import { igniteApi } from "@/lib/ignite-api";
import { currentSocial } from "@/features/music/stores/social-store";
import { syncPlayerState } from "@/hooks/use-player-sync";

export interface PlaybackTransportValue {
  togglePlayPause: () => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrevious: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  stopPlayback: () => Promise<void>;
}

export function usePlaybackTransport(): PlaybackTransportValue {
  const { isLoggedIn, selectedGuildId, setIsBotOnline } = useAuthCore();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const { addLiveEvent } = useLiveEvents();
  const { toast } = useToast();

  const togglePlayPause = useCallback(async () => {
    if (!isLoggedIn || isPlayerBusy) return;
    usePlayerStore.getState().setPendingAction("toggle");
    const prevPlaying = isPlaying;
    usePlayerStore.getState().setPlayerSnapshot({ isPlaying: !prevPlaying });
    try {
      const res = await igniteApi.control(selectedGuildId, "toggle");
      if (!res.success) {
        usePlayerStore.getState().setPlayerSnapshot({ isPlaying: prevPlaying });
        setIsBotOnline(false);
        toast(res.error || "El servicio del bot está desconectado o no responde.", "error");
        return;
      }
      setIsBotOnline(true);
      await syncPlayerState(selectedGuildId);
    } catch {
      usePlayerStore.getState().setPlayerSnapshot({ isPlaying: prevPlaying });
      setIsBotOnline(false);
      toast("Error al conectar con el bot de música.", "error");
    } finally {
      usePlayerStore.getState().setPendingAction(null);
    }
  }, [isLoggedIn, selectedGuildId, setIsBotOnline, isPlayerBusy, isPlaying, toast]);

  const skipNext = useCallback(async () => {
    if (!isLoggedIn || usePlayerStore.getState().isPlayerBusy) return;
    usePlayerStore.getState().setPendingAction("skip");
    let waitForTrackStart = false;
    try {
      const social = currentSocial(selectedGuildId);
      const res = await igniteApi.control(selectedGuildId, "skip", social?.roundId);
      if (!res.success) {
        toast(res.error || "No se pudo saltar la pista.", "error");
      } else if (res.pendingVote) {
        toast(res.message || "Voto registrado.", "info");
      } else {
        setIsBotOnline(true);
        waitForTrackStart = true;
      }
      await syncPlayerState(selectedGuildId);
    } catch {
      setIsBotOnline(false);
      toast("Error al conectar con el bot de música.", "error");
    } finally {
      if (!waitForTrackStart) {
        usePlayerStore.getState().setPendingAction(null);
      } else {
        // El endpoint confirma el salto antes de que DisTube termine de iniciar el audio.
        // SSE/polling libera el botón cuando detecta la nueva pista en reproducción.
        setTimeout(() => {
          if (usePlayerStore.getState().pendingAction === "skip") {
            usePlayerStore.getState().setPendingAction(null);
          }
        }, 45_000);
      }
    }
  }, [isLoggedIn, selectedGuildId, setIsBotOnline, toast]);

  const skipPrevious = useCallback(async () => {
    if (!isLoggedIn || isPlayerBusy) return;
    usePlayerStore.getState().setPendingAction("previous");
    try {
      const res = await igniteApi.control(selectedGuildId, "previous");
      if (!res.success) {
        toast(res.error || "No se pudo volver a la pista anterior.", "error");
      } else {
        setIsBotOnline(true);
      }
      await syncPlayerState(selectedGuildId);
    } catch {
      setIsBotOnline(false);
      toast("Error al conectar con el bot de música.", "error");
    } finally {
      usePlayerStore.getState().setPendingAction(null);
    }
  }, [isLoggedIn, selectedGuildId, setIsBotOnline, isPlayerBusy, toast]);

  const seekTo = useCallback(
    async (seconds: number) => {
      if (!isLoggedIn || !currentSong || usePlayerStore.getState().isPlayerBusy) return;
      const clamped = Math.max(0, Math.min(seconds, currentSong.duration));
      const { currentTime: previousTime, isPlaying: wasPlaying } = usePlayerStore.getState();
      usePlayerStore.getState().setPendingAction("seek");
      usePlayerStore.getState().setCurrentTime(clamped);
      let waitForPlaybackStart = false;
      try {
        const res = await igniteApi.control(selectedGuildId, "seek", clamped);
        if (!res.success) {
          usePlayerStore.getState().setCurrentTime(previousTime);
          toast(res.error || "No se pudo cambiar la posición de la canción.", "error");
          return;
        }
        if (wasPlaying) {
          usePlayerStore.getState().setPendingAction("seek", currentSong.id);
          waitForPlaybackStart = true;
        }
        await syncPlayerState(selectedGuildId);
      } catch {
        usePlayerStore.getState().setCurrentTime(previousTime);
        toast("Error al cambiar la posición de la canción.", "error");
      } finally {
        if (!waitForPlaybackStart) {
          usePlayerStore.getState().setPendingAction(null);
        } else {
          setTimeout(() => {
            const player = usePlayerStore.getState();
            if (player.pendingAction === "seek" && player.pendingTrackId === currentSong.id) {
              player.setPendingAction(null);
            }
          }, 45_000);
        }
      }
    },
    [isLoggedIn, selectedGuildId, currentSong, toast]
  );

  const stopPlayback = useCallback(async () => {
    const player = usePlayerStore.getState();
    const isTrackTransitioning = player.pendingAction === "skip" || player.pendingAction === "previous" || player.pendingAction === "play" || player.pendingAction === "autoplay";
    if (!isLoggedIn || (player.isPlayerBusy && !isTrackTransitioning)) return;
    usePlayerStore.getState().setPendingAction("stop");
    try {
      const res = await igniteApi.control(selectedGuildId, "stop");
      if (!res.success) {
        toast(res.error || "No se pudo detener el reproductor.", "error");
      } else {
        setIsBotOnline(true);
        usePlayerStore.getState().setPlayerSnapshot({
          currentSong: null,
          isPlaying: false,
          currentTime: 0,
        });
        useQueueStore.getState().setQueue([]);
        toast("Reproductor detenido y bot desconectado del canal de voz.", "info", { duration: 3500 });
        addLiveEvent({
          type: "voice_trigger",
          title: "Reproductor Detenido",
          description: "Reproducción finalizada y bot desconectado del canal de voz",
        });
      }
      await syncPlayerState(selectedGuildId);
    } catch {
      setIsBotOnline(false);
      toast("Error al conectar con el servicio del bot.", "error");
    } finally {
      usePlayerStore.getState().setPendingAction(null);
    }
  }, [isLoggedIn, selectedGuildId, setIsBotOnline, addLiveEvent, toast]);

  return { togglePlayPause, skipNext, skipPrevious, seekTo, stopPlayback };
}
