"use client";

import type { TTSMessage } from "@/types/domain";

/** Últimas emisiones TTS. El encabezado vive en el panel lateral. */
export function RecentTTSList({ messages }: { messages: TTSMessage[] }) {
  if (messages.length === 0) {
    return <p className="px-1 py-6 text-center text-xs text-fg-2">Aún no has emitido mensajes TTS.</p>;
  }

  return (
    <div className="space-y-1.5">
      {messages.slice(0, 8).map((msg) => (
        <div
          key={msg.id}
          className="flex h-14 flex-col justify-center gap-1 rounded-lg border border-line bg-raised px-3"
        >
          <p className="truncate text-xs text-fg">{msg.text}</p>
          <div className="flex items-center justify-between gap-2 text-xs text-fg-3">
            <span className="max-w-[70%] truncate rounded-md border border-line px-1.5 py-0.5 text-fg-2">
              {msg.voice}
            </span>
            <span className="shrink-0 font-mono tabular-nums">{msg.timestamp}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
