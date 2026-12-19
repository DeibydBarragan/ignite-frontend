"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { DiscordGuild } from "@/types/domain";
import { CoverImage } from "@/components/ui/cover-image";
import { Popover } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { useVoiceActions } from "@/hooks/use-voice-actions";
import { Check, ChevronDown, Headphones, Loader2, LogOut, RefreshCw, Server, Users } from "lucide-react";
import { getTabServiceStatus } from "@/lib/tab-service-status";
import { getServerTabSnapshot, getTabSnapshot, subscribeTab } from "@/lib/tab-store";

export interface ServerMenuProps {
  guilds: DiscordGuild[];
  selectedGuild: DiscordGuild | null;
  selectedGuildId: string;
  onSelectGuildId: (id: string) => void;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-xs">
      <span className="w-14 shrink-0 text-fg-3">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">{children}</div>
    </div>
  );
}

export function ServerMenu({
  guilds,
  selectedGuild,
  selectedGuildId,
  onSelectGuildId,
}: ServerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const { guildDiscovery, isBotOnline, isVoiceConnected, currentVoiceChannel, isBotInVoice, botVoiceChannel, isJoiningVoice } = useAuth();
  const activeTab = useSyncExternalStore(subscribeTab, getTabSnapshot, getServerTabSnapshot);
  const { handleJoin, handleLeave } = useVoiceActions();
  const status = getTabServiceStatus(activeTab, isBotOnline);
  const userInVoice = isVoiceConnected && currentVoiceChannel;
  const botInVoice = isBotInVoice && botVoiceChannel;

  const connection = {
    connecting: "Conectando…", retrying: "Reconectando…", connected: "Conectado",
    tunnel: "Túnel inaccesible", offline: "Bot desconectado",
    empty: "Sin servidores", unknown: "Sin conexión",
  }[guildDiscovery.status];
  if (guildDiscovery.status !== "connected" && guildDiscovery.status !== "connecting") {
    return (
      <button
        type="button"
        aria-label="Reintentar conexión con el servidor"
        title={`${connection}. Pulsa para reintentar ahora.`}
        onClick={guildDiscovery.retry}
        className="glass-btn flex h-9 items-center gap-2 px-3 text-xs md:h-10"
      >
        <RefreshCw size={15} aria-hidden="true" />
        <span className="hidden sm:inline">{connection}</span>
      </button>
    );
  }

  if (!selectedGuild) {
    return (
      <div role="status" aria-label="Conectando con el servidor" className="glass-btn flex h-9 items-center gap-2.5 px-3 md:h-10">
        <Skeleton className="w-7 h-7 rounded-lg shrink-0" />
        <div className="hidden space-y-1 sm:block">
          <Skeleton className="h-3 w-24 rounded-md" />
          <Skeleton className="h-2 w-16 rounded-md" />
        </div>
      </div>
    );
  }

  return (
    <div ref={anchorRef} className="min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Servidor y conexión: ${selectedGuild.name}`}
        className="glass-btn flex h-9 max-w-full items-center gap-2 px-2 text-left cursor-pointer md:h-10 md:gap-2.5 md:px-3"
      >
        <div className="relative shrink-0">
          <CoverImage
            src={selectedGuild.icon}
            alt={selectedGuild.name}
            sizes="28px"
            className="w-7 h-7 rounded-lg"
          />
          <span
            className="led absolute -bottom-0.5 -right-0.5 z-20 ring-2 ring-raised"
            data-state={status.isOnline ? undefined : "error"}
          />
        </div>
        <div className="min-w-0">
          <div className="max-w-[72px] truncate text-xs font-medium leading-tight text-fg sm:max-w-[160px]">
            {selectedGuild.name}
          </div>
          <div className="hidden items-center gap-1 whitespace-nowrap font-mono text-xs leading-tight tabular-nums text-fg-3 xl:flex">
            <Users size={12} strokeWidth={1.5} />
            <span>{selectedGuild.memberCount} miembros</span>
          </div>
        </div>
        <ChevronDown size={14} strokeWidth={1.5} className="ml-0.5 hidden shrink-0 text-fg-3 sm:block" />
      </button>

      <Popover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        anchor={anchorRef}
        label="Servidor y conexión"
        align="start"
        className="max-h-[min(70dvh,32rem)] overflow-y-auto custom-scrollbar md:w-80"
      >
        <div className="px-3 py-1.5 text-xs text-fg-3 flex items-center gap-1.5">
          <Server size={12} strokeWidth={1.5} />
          <span>Servidor</span>
        </div>
        <div className="mt-1 space-y-1">
          {guilds.map((g) => {
            const isSelected = g.id === selectedGuildId;
            return (
              <button
                key={g.id}
                onClick={() => {
                  onSelectGuildId(g.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-colors cursor-pointer ${
                  isSelected ? "bg-accent-soft text-accent font-medium" : "hover:bg-raised text-fg"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CoverImage src={g.icon} alt={g.name} sizes="28px" className="w-7 h-7 rounded-lg" />
                  <div className="truncate">
                    <div className="text-xs truncate">{g.name}</div>
                    <div className="text-xs text-fg-3">{g.voiceChannels.length} canales de voz</div>
                  </div>
                </div>
                {isSelected && <Check size={14} strokeWidth={1.5} className="text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
        <div className="mt-2 border-t border-line pt-2">
          <DetailRow label="Servicio">
            <span
              className={`flex min-w-0 items-center gap-2 truncate font-medium ${status.isOnline ? "text-fg" : "text-danger"}`}
            >
              <span className="led" data-state={status.isOnline ? undefined : "error"} />
              {status.label}
            </span>
          </DetailRow>
          <DetailRow label="Tú">
            {userInVoice ? (
              <>
                <span className="truncate font-medium text-fg">{currentVoiceChannel.name}</span>
                <span className="shrink-0 font-mono tabular-nums text-fg-3">{currentVoiceChannel.userCount}</span>
              </>
            ) : (
              <span className="text-fg-3">Sin canal de voz</span>
            )}
          </DetailRow>
          <DetailRow label="Bot">
            {botInVoice ? (
              <>
                <span className="truncate font-medium text-fg">{botVoiceChannel.name}</span>
                <button
                  type="button"
                  onClick={handleLeave}
                  disabled={isJoiningVoice}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-fg-2 transition-colors hover:bg-raised hover:text-danger disabled:opacity-50"
                >
                  <LogOut size={12} />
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
                  title="Unir el bot al chat de voz"
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-fg-2 transition-colors hover:bg-raised hover:text-fg disabled:pointer-events-none disabled:opacity-50"
                >
                  {isJoiningVoice ? <Loader2 size={12} className="animate-spin" /> : <Headphones size={12} />}
                  <span>Unir bot</span>
                </button>
              </>
            )}
          </DetailRow>
        </div>
      </Popover>
    </div>
  );
}
