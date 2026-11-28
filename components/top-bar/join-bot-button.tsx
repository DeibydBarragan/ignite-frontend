"use client";

import { Headphones, Loader2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useVoiceActions } from "@/hooks/use-voice-actions";

/** Unir el bot al chat de voz. Solo se muestra si el bot no está en un canal. En celular vive en el menú de estado. */
export function JoinBotButton() {
  const { isBotInVoice, isJoiningVoice, isBotOnline } = useAuth();
  const { handleJoin } = useVoiceActions();

  if (isBotInVoice) return null;

  return (
    <button
      type="button"
      onClick={handleJoin}
      disabled={isJoiningVoice || !isBotOnline}
      title="Unir el bot al chat de voz sin poner música (para escuchar comandos o estar presente)"
      className="glass-btn hidden h-9 shrink-0 items-center gap-2 px-3 text-xs text-fg-2 hover:text-fg disabled:pointer-events-none disabled:opacity-50 md:flex"
    >
      {isJoiningVoice ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <Headphones size={14} strokeWidth={1.5} />
      )}
      <span>Unir bot</span>
    </button>
  );
}
