"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, X } from "lucide-react";
import { useLiveEvents } from "@/context/live-events-context";
import { useMounted } from "@/hooks/use-mounted";
import { ActivityFeed } from "@/features/soundboard/components/activity-feed";

function Drawer({ onClose }: { onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-(--z-modal)">
      <div className="fixed inset-0 glass-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label="Actividad"
        className="glass-drawer drawer-enter fixed right-0 top-0 flex h-dvh w-[min(24rem,100vw)] flex-col gap-4 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-medium text-fg">Actividad</h2>
            <p className="mt-0.5 text-xs text-fg-2">Últimos eventos de música, voz y soundboard</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar actividad"
            className="glass-btn flex h-8 w-8 shrink-0 items-center justify-center text-fg-3 hover:text-fg"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        <ActivityFeed />
      </aside>
    </div>
  );
}

/** Botón de la barra que abre el cajón de actividad. Un LED avisa si llegaron eventos desde la última vez que se abrió. */
export function ActivityDrawer() {
  const { liveEvents } = useLiveEvents();
  const mounted = useMounted();
  const [isOpen, setIsOpen] = useState(false);
  const [seenId, setSeenId] = useState<string | null>(null);

  const newestId = liveEvents[0]?.id ?? null;
  const hasUnread = !isOpen && newestId !== null && newestId !== seenId;

  const open = () => {
    setSeenId(newestId);
    setIsOpen(true);
  };
  const close = () => {
    setSeenId(newestId);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={hasUnread ? "Actividad, hay eventos nuevos" : "Actividad"}
        title="Actividad"
        className="glass-btn relative flex h-9 w-9 shrink-0 items-center justify-center text-fg-2 hover:text-fg"
      >
        <Activity size={16} strokeWidth={1.5} />
        {hasUnread && <span className="led absolute right-1.5 top-1.5" aria-hidden="true" />}
      </button>
      {mounted && isOpen && createPortal(<Drawer onClose={close} />, document.body)}
    </>
  );
}
