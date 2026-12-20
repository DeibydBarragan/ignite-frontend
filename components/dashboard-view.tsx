"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/context/auth-context";
import { usePlayerStore } from "@/features/music/stores/player-store";
import dynamic from "next/dynamic";
import { AuthWall } from "@/features/auth/components/auth-wall";
import { SharedPlaylist, rememberInvite } from "@/features/music/components/playlists/shared-playlist";
import { AppNav } from "@/components/app-nav";
import { MusicView } from "@/features/music/components/music-view/music-view";
import {
  SoundboardViewSkeleton,
  TtsViewSkeleton,
  VoiceViewSkeleton,
} from "@/components/ui/view-skeletons";
import { PlayerBar } from "@/features/music/components/player-bar/player-bar";
import {
  getServerTabSnapshot,
  getTabSnapshot,
  normalizeTabUrl,
  subscribeTab,
} from "@/lib/tab-store";

const SoundboardView = dynamic(
  () =>
    import("@/features/soundboard/components/soundboard-view").then(
      (m) => m.SoundboardView
    ),
  {
    loading: () => <SoundboardViewSkeleton />,
    ssr: false,
  }
);

const TTSView = dynamic(
  () =>
    import("@/features/tts/components/tts-view").then((m) => m.TTSView),
  {
    loading: () => <TtsViewSkeleton />,
    ssr: false,
  }
);

const VoiceView = dynamic(
  () =>
    import("@/features/voice/components/voice-view").then((m) => m.VoiceView),
  {
    loading: () => <VoiceViewSkeleton />,
    ssr: false,
  }
);

export function DashboardView() {
  const { isLoggedIn, isLoadingAuth, loginDiscord } = useAuth();
  const hasSong = usePlayerStore((s) => s.currentSong !== null);
  const isPlayerCollapsed = usePlayerStore((s) => s.isPlayerCollapsed);
  const activeTab = useSyncExternalStore(subscribeTab, getTabSnapshot, getServerTabSnapshot);

  useEffect(() => {
    normalizeTabUrl(getTabSnapshot());

    // Precarga silenciosa en tiempo ocioso para que el cambio de pestaña sea inmediato
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const idleId = (window as unknown as { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(() => {
        void import("@/features/soundboard/components/soundboard-view");
        void import("@/features/tts/components/tts-view");
        void import("@/features/voice/components/voice-view");
      });
      return () => {
        if ("cancelIdleCallback" in window) {
          (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
        }
      };
    }
  }, []);

  if (!isLoggedIn && !isLoadingAuth) {
    return <AuthWall isLoading={isLoadingAuth} onLogin={() => { rememberInvite(); return loginDiscord(); }} />;
  }

  return (
    <div className="min-h-screen flex flex-col relative selection:bg-accent selection:text-accent-ink">
      <AppNav />
      <main
        className="page-container page-main flex-1 flex flex-col gap-6"
        data-player={hasSong ? (isPlayerCollapsed ? "collapsed" : "expanded") : "none"}
      >
        <div key={activeTab} className="flex-1 view-enter">
          {activeTab === "music" && <MusicView />}
          {activeTab === "soundboard" && <SoundboardView />}
          {activeTab === "tts" && <TTSView />}
          {activeTab === "voice" && <VoiceView />}
        </div>
      </main>
      {isLoggedIn && <SharedPlaylist />}
      <PlayerBar />
    </div>
  );
}
