"use client";

import { useEffect, useCallback } from "react";
import { create } from "zustand";
import { useAuth } from "@/context/auth-context";
import { igniteApi } from "@/lib/ignite-api";
import { setApiDevMode } from "@/lib/http";

export const DEV_USER_IDS = (
  process.env.NEXT_PUBLIC_DEV_USER_IDS || "472144161357824000"
)
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export function isDevUserId(userId?: string | null): boolean {
  if (!userId) return false;
  return DEV_USER_IDS.includes(userId.trim());
}

const STORAGE_KEY = "ignite_dev_mode_active";

interface DevModeStore {
  isDevMode: boolean;
  isLoaded: boolean;
  setDevMode: (val: boolean) => void;
  setLoaded: (val: boolean) => void;
}

export const useDevModeStore = create<DevModeStore>((set) => ({
  isDevMode: false,
  isLoaded: false,
  setDevMode: (val) => {
    set({ isDevMode: val });
    setApiDevMode(val);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, String(val));
      } catch {}
    }
  },
  setLoaded: (val) => set({ isLoaded: val }),
}));

export function useDevMode() {
  const { user } = useAuth();
  const userId = user?.id;
  const isDevMode = useDevModeStore((s) => s.isDevMode);
  const isLoaded = useDevModeStore((s) => s.isLoaded);
  const setDevMode = useDevModeStore((s) => s.setDevMode);
  const setLoaded = useDevModeStore((s) => s.setLoaded);

  const isDevUser = Boolean(userId && DEV_USER_IDS.includes(userId));

  // Load initial local preference and sync with bot backend
  useEffect(() => {
    if (!isDevUser) {
      if (useDevModeStore.getState().isDevMode) setDevMode(false);
      return;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        const active = stored === "true";
        setDevMode(active);
      }
    } catch {
      // localStorage unavailable or SSR
    }

    // Sync with bot backend if reachable
    igniteApi
      .getDevMode(userId)
      .then((backendActive) => {
        setDevMode(backendActive);
      })
      .catch(() => undefined)
      .finally(() => {
        setLoaded(true);
      });
  }, [isDevUser, userId, setDevMode, setLoaded]);

  const toggleDevMode = useCallback(async () => {
    if (!isDevUser || !userId) return false;

    const nextState = !isDevMode;
    setDevMode(nextState);

    try {
      await igniteApi.setDevMode(nextState, userId);
    } catch (err) {
      console.warn("Could not sync dev mode with bot backend:", err);
    }

    return nextState;
  }, [isDevUser, isDevMode, userId, setDevMode]);

  return {
    isDevUser,
    isDevMode,
    toggleDevMode,
    isLoaded,
  };
}
