"use client";

import { useRef, useState } from "react";
import type { DiscordGuild } from "@/types/domain";
import { CoverImage } from "@/components/ui/cover-image";
import { Popover } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Server, ChevronDown, Check, Users } from "lucide-react";

export interface GuildSelectorProps {
  guilds: DiscordGuild[];
  selectedGuild: DiscordGuild | null;
  selectedGuildId: string;
  onSelectGuildId: (id: string) => void;
}

export function GuildSelector({
  guilds,
  selectedGuild,
  selectedGuildId,
  onSelectGuildId,
}: GuildSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  if (!selectedGuild) {
    return (
      <div className="glass-btn flex h-9 items-center gap-2.5 px-3 md:h-10">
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
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Servidor: ${selectedGuild.name}`}
        className="glass-btn flex h-9 max-w-full items-center gap-2 px-2 text-left cursor-pointer md:h-10 md:gap-2.5 md:px-3"
      >
        <div className="relative shrink-0">
          <CoverImage
            src={selectedGuild.icon}
            alt={selectedGuild.name}
            sizes="28px"
            className="w-7 h-7 rounded-lg"
          />
          <span className="led absolute -bottom-0.5 -right-0.5 ring-2 ring-raised" />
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

      <Popover isOpen={isOpen} onClose={() => setIsOpen(false)} anchor={anchorRef} label="Servidores disponibles" align="start" className="md:w-64">
        <div className="px-3 py-1.5 text-xs text-fg-3 flex items-center gap-1.5">
          <Server size={12} strokeWidth={1.5} />
          <span>Servidores disponibles</span>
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
      </Popover>
    </div>
  );
}
