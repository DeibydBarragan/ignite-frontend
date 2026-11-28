"use client";

import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/ui/toast";

/** Unir o sacar al bot del canal de voz, con el aviso correspondiente. */
export function useVoiceActions() {
  const { joinVoice, leaveVoice } = useAuth();
  const { toast } = useToast();

  const handleJoin = async () => {
    const success = await joinVoice();
    if (success) {
      toast("Bot conectado al canal de voz", "success");
    } else {
      toast("No se pudo conectar al canal de voz. Verifica que el bot esté en el servidor.", "error");
    }
  };

  const handleLeave = async () => {
    const success = await leaveVoice();
    if (success) {
      toast("Bot desconectado del canal de voz", "info");
    } else {
      toast("Error al desconectar el bot.", "error");
    }
  };

  return { handleJoin, handleLeave };
}
