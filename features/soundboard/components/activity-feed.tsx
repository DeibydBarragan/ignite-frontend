"use client";

import { useLiveEvents } from "@/context/live-events-context";

/** Monitor de eventos de música, voz y soundboard. Se muestra dentro del cajón de actividad de la barra. */
export function ActivityFeed() {
  const { liveEvents, clearLiveEvents } = useLiveEvents();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <span className="led" aria-hidden="true" />
          <h3 className="text-xs font-medium text-fg">Monitor de actividad</h3>
        </div>
        <button
          onClick={clearLiveEvents}
          className="cursor-pointer text-xs text-fg-3 transition-colors hover:text-fg"
        >
          Limpiar
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
        {liveEvents.length === 0 ? (
          <p className="py-8 text-center text-xs text-fg-3">
            Esperando eventos de música, voz o soundboard
          </p>
        ) : (
          liveEvents.map((evt) => (
            <div key={evt.id} className="space-y-0.5 rounded-lg border border-line bg-raised p-2.5 text-xs">
              <div className="flex items-center justify-between text-xs text-fg-3">
                <span className="font-medium text-fg">{evt.title}</span>
                <span className="font-mono tabular-nums">{evt.timestamp}</span>
              </div>
              <p className="text-xs leading-relaxed text-fg-2">{evt.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
