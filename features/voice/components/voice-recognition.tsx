"use client";

import { AudioLines, CircleAlert, LoaderCircle, Mic, MicOff, Radio, Zap } from "lucide-react";
import { useRecognition } from "../hooks/use-recognition";

const stages = {
  loading: ["Consultando el receptor…", LoaderCircle, "text-fg-3"],
  unknown: ["Estado no disponible", CircleAlert, "text-fg-2"],
  paused: ["Comandos de voz pausados", MicOff, "text-fg-2"],
  disconnected: ["Bot desconectado", MicOff, "text-fg-2"],
  offline: ["Sin conexión al canal de voz", MicOff, "text-fg-2"],
  waiting: ["Esperando palabra de activación", Mic, "text-positive"],
  listening: ["Escuchando", AudioLines, "text-blue-700 dark:text-blue-300"],
  processing: ["Procesando solicitud", LoaderCircle, "text-warning"],
  executing: ["Ejecutando comando", Zap, "text-violet-700 dark:text-violet-300"],
  error: ["No se pudo interpretar o ejecutar la solicitud", CircleAlert, "text-danger"],
} as const;

interface RecognitionProps {
  guildId: string;
  online: boolean;
  enabled: boolean;
  wakeWord: string;
}

export function VoiceRecognition({ guildId, online, enabled, wakeWord }: RecognitionProps) {
  const stage = useRecognition(guildId, online && enabled);
  const status = !online ? "disconnected" : !enabled ? "paused" : stage;
  const [label, Icon, color] = stages[status];
  const wake = wakeWord.split(",")[0].trim() || "Ignite";

  return (
    <section aria-label="Ignite Voice" className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-line bg-raised px-4 py-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Radio size={18} className="text-accent" aria-hidden /> Ignite Voice
      </div>
      <div role="status" aria-atomic="true" className={`flex min-w-0 items-center gap-2 text-sm ${color}`}>
        <Icon size={16} aria-hidden className={status === "processing" || status === "loading" ? "motion-safe:animate-spin" : "shrink-0"} />
        {label}
      </div>
      {status === "waiting" && (
        <p className="min-w-0 break-words text-xs text-fg-2 sm:ml-auto">Prueba «{wake}, ¿qué canción está sonando?»</p>
      )}
    </section>
  );
}
