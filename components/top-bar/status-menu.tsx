"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, Headphones, Loader2, LogOut } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useVoiceActions } from "@/hooks/use-voice-actions";
import { Popover } from "@/components/ui/popover";
import { getServerTabSnapshot, getTabSnapshot, subscribeTab } from "@/lib/tab-store";
import { getTabServiceStatus } from "@/lib/tab-service-status";

interface RowProps {
  state?: "idle" | "error";
  label: string;
  children: React.ReactNode;
}

function Row({ state, label, children }: RowProps) {
  return (
    <div className="flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-xs">
      <span className="led" data-state={state} />
      <span className="w-14 shrink-0 text-fg-3">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">{children}</div>
    </div>
  );
}

/**
 * Estado de conexión en la barra: un LED con el estado del servicio de la pestaña activa.
 * Al abrirlo muestra en qué canal estás tú y en cuál está el bot, con salir o unir.
 */
export function StatusMenu() {
  const {
    isBotOnline,
    isVoiceConnected,
    currentVoiceChannel,
    isBotInVoice,
    botVoiceChannel,
    isJoiningVoice,
  } = useAuth();
  const activeTab = useSyncExternalStore(subscribeTab, getTabSnapshot, getServerTabSnapshot);
  const { handleJoin, handleLeave } = useVoiceActions();
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const status = getTabServiceStatus(activeTab, isBotOnline);
  const userInVoice = isVoiceConnected && currentVoiceChannel;
  const botInVoice = isBotInVoice && botVoiceChannel;

  return (
    <div ref={anchorRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Estado de conexión: ${status.label}`}
        title={status.title}
        className={`glass-btn flex h-9 shrink-0 items-center gap-2 px-2.5 text-xs md:px-3 ${
          status.isOnline ? "text-fg-2 hover:text-fg" : "text-danger"
        }`}
      >
        <span className="led" data-state={status.isOnline ? undefined : "error"} />
        <span className="hidden whitespace-nowrap xl:inline">{status.label}</span>
        <ChevronDown size={14} strokeWidth={1.5} className="hidden shrink-0 text-fg-3 md:block" />
      </button>

      <Popover isOpen={isOpen} onClose={() => setIsOpen(false)} anchor={anchorRef} label="Estado de conexión" className="md:w-80">
        <Row state={status.isOnline ? undefined : "error"} label="Servicio">
          <span className={`truncate font-medium ${status.isOnline ? "text-fg" : "text-danger"}`}>{status.label}</span>
        </Row>

        <Row state={userInVoice ? undefined : "idle"} label="Tú">
          {userInVoice ? (
            <>
              <span className="truncate font-medium text-fg">{currentVoiceChannel.name}</span>
              <span className="shrink-0 font-mono tabular-nums text-fg-3">{currentVoiceChannel.userCount}</span>
            </>
          ) : (
            <span className="text-fg-3">Sin canal de voz</span>
          )}
        </Row>

        <Row state={botInVoice ? undefined : "idle"} label="Bot">
          {botInVoice ? (
            <>
              <span className="truncate font-medium text-fg">{botVoiceChannel.name}</span>
              <button
                type="button"
                onClick={handleLeave}
                disabled={isJoiningVoice}
                title="Desconectar al bot del chat de voz"
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-fg-2 transition-colors hover:bg-raised hover:text-danger disabled:opacity-50"
              >
                <LogOut size={12} strokeWidth={1.5} />
                <span>Desconectar</span>
              </button>
            </>
          ) : (
            <>
              <span className="text-fg-3">Fuera del canal</span>
              <button
                type="button"
                onClick={handleJoin}
                disabled={isJoiningVoice || !isBotOnline}
                title="Unir el bot al chat de voz sin poner música (para escuchar comandos o estar presente)"
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-fg-2 transition-colors hover:bg-raised hover:text-fg disabled:pointer-events-none disabled:opacity-50"
              >
                {isJoiningVoice ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Headphones size={12} strokeWidth={1.5} />
                )}
                <span>Unir al chat</span>
              </button>
            </>
          )}
        </Row>
      </Popover>
    </div>
  );
}
