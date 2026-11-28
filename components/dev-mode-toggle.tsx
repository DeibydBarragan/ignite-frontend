"use client";

import { useDevMode } from "@/features/auth/hooks/use-dev-mode";
import { useToast } from "@/components/ui/toast";
import { Terminal } from "lucide-react";

/** Interruptor del modo desarrollador, para el menú de la cuenta. Solo lo ven los usuarios dev. */
export function DevModeSwitch() {
  const { isDevUser, isDevMode, toggleDevMode } = useDevMode();
  const { toast } = useToast();

  if (!isDevUser) return null;

  const handleClick = async () => {
    const nextState = await toggleDevMode();
    if (nextState) {
      toast(
        "Modo dev activado. Tus reproducciones no se registrarán en la base de datos.",
        "info"
      );
    } else {
      toast(
        "Modo dev desactivado. Tus reproducciones se registrarán con normalidad.",
        "success"
      );
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDevMode}
      onClick={handleClick}
      title={
        isDevMode
          ? "Modo desarrollador activo: las canciones que reproduzcas no se guardarán en Supabase (song_plays)."
          : "Modo desarrollador inactivo: actívalo para no registrar tus reproducciones en la base de datos."
      }
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-raised"
    >
      <span className="flex min-w-0 items-center gap-2">
        <Terminal size={14} strokeWidth={1.5} className={isDevMode ? "text-warning" : "text-fg-3"} />
        <span className="min-w-0">
          <span className="block text-xs text-fg">Modo dev</span>
          <span className="block text-xs text-fg-3">No se registran tus reproducciones</span>
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
          isDevMode ? "border-warning bg-warning" : "border-line bg-raised"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full transition-transform ${
            isDevMode ? "translate-x-4 bg-page" : "bg-fg-3"
          }`}
        />
      </span>
    </button>
  );
}
