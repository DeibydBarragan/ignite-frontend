"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { STORAGE_KEYS } from "@/lib/storage-keys";

type Theme = "light" | "dark" | "system";
let selected: Theme = "dark";
const preference = () => selected;
const scheme = "(prefers-color-scheme: dark)";

function renderTheme() {
  document.documentElement.classList.toggle("dark", selected === "dark" ||
    (selected === "system" && matchMedia(scheme).matches));
  emitTheme();
}

export function SystemTheme() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === "light" || saved === "dark" || saved === "system") selected = saved;
    } catch { /* Usar el tema actual. */ }
    renderTheme();
    const media = matchMedia(scheme);
    media.addEventListener("change", renderTheme);
    return () => media.removeEventListener("change", renderTheme);
  }, []);
  return null;
}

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
  selected = next;
  renderTheme();
  try {
    localStorage.setItem(STORAGE_KEYS.theme, next);
  } catch {
    // storage bloqueado
  }
  if (notify) window.dispatchEvent(new CustomEvent("ignite-theme", { detail: next }));
}

/** Botón de ícono que alterna el tema. Se usa donde no hay menú, como en la pantalla de acceso. */
export function ThemeToggle() {
  const mounted = useMounted();
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);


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
  { id: "system", label: "Sistema", icon: <Monitor size={14} strokeWidth={1.5} /> },
];

export function ThemeSwitch({ system = false }: { system?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, system ? preference : getThemeSnapshot, getServerThemeSnapshot);

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="flex items-center gap-0.5 rounded-lg border border-line bg-raised p-0.5"
    >
      {THEME_OPTIONS.filter(opt => system || opt.id !== "system").map((opt) => {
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
