"use client";

import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { NavTabs } from "@/components/top-bar/nav-tabs";
import { JoinBotButton } from "@/components/top-bar/join-bot-button";
import { StatusMenu } from "@/components/top-bar/status-menu";
import { ActivityDrawer } from "@/components/top-bar/activity-drawer";
import { GuildSelector } from "@/features/guild/components/guild-selector";
import { UserBadge } from "@/features/auth/components/user-badge";
import { setActiveTab } from "@/lib/tab-store";
import { Flame } from "lucide-react";

/**
 * Barra única. Escritorio: marca, pestañas y, a la derecha, servidor, estado, actividad y cuenta.
 * El tema y el modo dev viven en el menú de la cuenta.
 * Celular: dos filas (marca con servidor y controles; pestañas debajo).
 */
export function AppNav() {
  const { user, isLoggedIn, loginDiscord, logoutDiscord, guilds, selectedGuild, selectedGuildId, setSelectedGuildId } =
    useAuth();

  const handleBrandClick = () => {
    setActiveTab("music");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header className="glass-bar sticky top-0 z-(--z-bar)">
      <div className="page-container flex flex-wrap items-center gap-x-3 gap-y-2 py-2 md:h-(--bar-h) md:flex-nowrap md:gap-x-4 md:py-0">
        {/* Marca: llama plana y nombre en minúscula */}
        <Link
          href="/"
          onClick={handleBrandClick}
          className="order-1 flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-lg transition-opacity hover:opacity-85"
          aria-label="Ir a la página de inicio de Ignite"
        >
          <Flame size={22} strokeWidth={1.75} fill="currentColor" className="text-accent" />
          <span className="text-lg font-medium text-fg">ignite</span>
        </Link>

        <NavTabs className="order-3 w-full md:order-2 md:w-auto" />

        <div className="order-2 flex min-w-0 flex-1 items-center justify-end gap-2 md:order-3">
          <GuildSelector
            guilds={guilds}
            selectedGuild={selectedGuild}
            selectedGuildId={selectedGuildId}
            onSelectGuildId={setSelectedGuildId}
          />
          <JoinBotButton />
          <StatusMenu />
          <ActivityDrawer />
          <UserBadge
            user={user}
            isLoggedIn={isLoggedIn}
            onLogin={loginDiscord}
            onLogout={logoutDiscord}
          />
        </div>
      </div>
    </header>
  );
}
