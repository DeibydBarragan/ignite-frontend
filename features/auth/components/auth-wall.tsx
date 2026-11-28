"use client";

import { Flame, Loader2, LogIn } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export interface AuthWallProps {
  isLoading: boolean;
  onLogin: () => void;
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <Flame size={22} strokeWidth={1.75} fill="currentColor" className="text-accent" />
      <span className="text-lg font-medium text-fg">ignite</span>
    </div>
  );
}

export function AuthWall({ isLoading, onLogin }: AuthWallProps) {
  if (isLoading) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center gap-4 p-8 min-h-[60vh]">
        <Brand />
        <div className="flex items-center gap-2 text-xs text-fg-2">
          <Loader2 size={14} className="animate-spin text-fg-3" />
          <span>Verificando sesión con Discord</span>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 w-full relative">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        <ThemeToggle />
      </div>
      <div className="glass-panel w-full max-w-sm p-8 flex flex-col items-center text-center">
        <Brand />

        <p className="mt-8 text-xs text-fg-3">Acceso restringido</p>
        <h2 className="mt-1 text-xl font-medium text-fg">Inicia sesión</h2>
        <p className="mt-2 text-sm text-fg-2">
          Conecta tu cuenta de Discord para controlar la música y ver tus favoritos.
        </p>

        <button
          onClick={onLogin}
          className="mt-6 w-full h-10 px-4 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-sm font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
        >
          <LogIn size={16} strokeWidth={1.5} />
          <span>Conectar con Discord</span>
        </button>

        <p className="mt-4 text-xs text-fg-3">
          Solo verificamos tu usuario de Discord para sincronizar tus favoritos.
        </p>
      </div>
    </main>
  );
}
