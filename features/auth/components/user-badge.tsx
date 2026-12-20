"use client";

import dynamic from "next/dynamic";
import { useGuildStore } from "@/features/guild/guild-store";
import { useRef, useState } from "react";
import type { DiscordUser } from "@/types/domain";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CoverImage } from "@/components/ui/cover-image";
import { Popover } from "@/components/ui/popover";
import { ThemeSwitch } from "@/components/theme-toggle";
import { DevModeSwitch } from "@/components/dev-mode-toggle";
import { useDevMode } from "@/features/auth/hooks/use-dev-mode";
import { Palette, ChevronDown, LogOut, LogIn, SlidersHorizontal } from "lucide-react";

const Appearance = dynamic(() => import("@/components/appearance").then(m => m.Appearance));
const GuildAdmin = dynamic(() => import("@/features/music/components/guild-admin").then(m => m.GuildAdmin));

export interface UserBadgeProps {
  user: DiscordUser | null;
  isLoggedIn: boolean;
  onLogin: () => void;
  onLogout: () => void;
}

export function UserBadge({ user, isLoggedIn, onLogin, onLogout }: UserBadgeProps) {
  const guildId = useGuildStore(s => s.selectedGuildId);
  const [appearance, showAppearance] = useState(false);
  const [admin, setAdmin] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const { isDevUser, isDevMode } = useDevMode();

  if (!isLoggedIn || !user) {
    return (
      <button
        onClick={onLogin}
        className="flex h-9 items-center gap-2 px-3 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-colors cursor-pointer"
      >
        <LogIn size={14} strokeWidth={1.5} />
        <span>Conectar Discord</span>
      </button>
    );
  }

  return (
    <>
      <div ref={anchorRef}>
        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-haspopup="dialog"
          aria-expanded={isMenuOpen}
          aria-label={`Cuenta de @${user.username}`}
          className="glass-btn flex h-9 shrink-0 items-center gap-2 px-1.5 md:px-2.5"
        >
          <div className="relative">
            <CoverImage src={user.avatar} alt={user.username} sizes="24px" className="w-6 h-6 rounded-full" />
            <span className="led absolute -bottom-0.5 -right-0.5 z-20 ring-2 ring-raised" />
            {isDevUser && isDevMode && (
              <span
                className="led absolute -right-0.5 -top-0.5 z-20 ring-2 ring-raised"
                data-state="warn"
                title="Modo dev activo"
              />
            )}
          </div>
          <span className="hidden text-xs font-medium text-fg xl:block">@{user.username}</span>
          <ChevronDown size={14} strokeWidth={1.5} className="hidden shrink-0 text-fg-3 xl:block" />
        </button>

        <Popover isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} anchor={anchorRef} label="Cuenta" className="md:w-72">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <CoverImage src={user.avatar} alt={user.username} sizes="32px" className="h-8 w-8 shrink-0 rounded-full" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-fg">@{user.username}</p>
              <p className="text-xs text-fg-3">Cuenta de Discord</p>
            </div>
          </div>

          <div className="mt-1 border-t border-line pt-2">
            <div className="flex items-center justify-between gap-3 px-2 py-1">
              <span className="text-xs text-fg-2">Tema</span>
              <ThemeSwitch />
            </div>
            <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-fg-2 hover:bg-raised hover:text-fg"
              onClick={() => { setIsMenuOpen(false); showAppearance(true); }}>
              <Palette size={14} /> Apariencia e instalación
            </button>
            <DevModeSwitch />
            {guildId && <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-fg-2 hover:bg-raised hover:text-fg"
              onClick={() => {setIsMenuOpen(false);setAdmin(guildId);}}>
              <SlidersHorizontal size={14} /> Administración del servidor
            </button>}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              setIsLogoutModalOpen(true);
            }}
            className="mt-2 flex w-full cursor-pointer items-center gap-2 border-t border-line px-2 pb-1.5 pt-3 text-xs text-fg-2 transition-colors hover:text-danger"
          >
            <LogOut size={14} strokeWidth={1.5} />
            <span>Cerrar sesión</span>
          </button>
        </Popover>
      </div>

      {appearance && <Appearance close={() => showAppearance(false)} />}
      {admin && admin === guildId && <GuildAdmin key={guildId} guildId={guildId} close={() => setAdmin("")} />}
      <ConfirmDialog
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={onLogout}
        maxWidth="sm"
        icon={<LogOut size={20} strokeWidth={1.5} />}
        title="Cerrar sesión"
        subtitle="¿Estás seguro de que deseas salir?"
        confirmText="Cerrar sesión"
        confirmVariant="danger"
        confirmIcon={<LogOut size={14} />}
      >
        <div className="space-y-3.5">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-raised border border-line">
            <div className="relative shrink-0">
              <CoverImage src={user.avatar} alt={user.username} sizes="40px" className="w-10 h-10 rounded-full" />
              <span className="led absolute bottom-0 right-0 z-20 ring-2 ring-raised" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-fg truncate">@{user.username}</p>
              <p className="text-xs text-fg-2">
                Tu biblioteca y favoritos seguirán guardados para cuando regreses.
              </p>
            </div>
          </div>
        </div>
      </ConfirmDialog>
    </>
  );
}
