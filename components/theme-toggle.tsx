"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { STORAGE_KEYS } from "@/lib/storage-keys";

type Theme = "light" | "dark";

const themeListeners = new Set<() => void>();

function emitTheme() {
  themeListeners.forEach((listener) => listener());
}

function subscribeTheme(callback: () => void): () => void {
  themeListeners.add(callback);
  return () => {
    themeListeners.delete(callback);
  };
}

function getThemeSnapshot(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

export function applyTheme(next: Theme, notify = true) {
  document.documentElement.classList.toggle("dark", next === "dark");
  try {
    localStorage.setItem(STORAGE_KEYS.theme, next);
  } catch {
    // storage bloqueado
  }
  emitTheme();
  if (notify) window.dispatchEvent(new CustomEvent("ignite-theme", { detail: next }));
}

/** Botón de ícono que alterna el tema. Se usa donde no hay menú, como en la pantalla de acceso. */
export function ThemeToggle() {
  const mounted = useMounted();
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    const isDark =
      document.documentElement.classList.contains("dark") ||
      (!(STORAGE_KEYS.theme in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
    emitTheme();
  }, []);

  if (!mounted) {
    return (
      <div className="glass-btn h-9 w-9 opacity-50" />
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      isIconOnly
      onPress={() => applyTheme(getThemeSnapshot() === "dark" ? "light" : "dark")}
      aria-label="Alternar tema"
      className="glass-btn flex h-9 w-9 items-center justify-center text-fg-2 hover:text-fg"
    >
      {theme === "dark" ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
    </Button>
  );
}

const THEME_OPTIONS: { id: Theme; label: string; icon: React.ReactNode }[] = [
  { id: "light", label: "Claro", icon: <Sun size={14} strokeWidth={1.5} /> },
  { id: "dark", label: "Oscuro", icon: <Moon size={14} strokeWidth={1.5} /> },
];

/** Control de dos opciones (Claro y Oscuro) para el menú de la cuenta. */
export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="flex items-center gap-0.5 rounded-lg border border-line bg-raised p-0.5"
    >
      {THEME_OPTIONS.map((opt) => {
        const selected = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => applyTheme(opt.id)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors ${
              selected ? "bg-card font-medium text-fg" : "text-fg-2 hover:text-fg"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
