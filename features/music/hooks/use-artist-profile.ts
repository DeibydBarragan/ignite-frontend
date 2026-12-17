"use client";

import { useEffect, useState } from "react";
import { discoveryApi } from "@/lib/music-discovery";
import type { Profile } from "../lib/artist-catalog";

export function useArtistProfile(id: string) {
  const [profile, setProfile] = useState<Profile>();
  const [error, setError] = useState<"profile" | "presenting">();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function fetchProfile() {
      let data = profile;
      if (!data) {
        const result = await discoveryApi.profile(id, signal);
        if (signal.aborted) return;
        if (!result.ok) return setError("profile");
        data = result.data;
        setProfile(data);
        return;
      }
      if (data.presenting !== undefined) return;
      const playlist = await discoveryApi.presenting(id, signal);
      if (signal.aborted) return;
      if (!playlist.ok) return setError("presenting");
      setProfile({ ...data, presenting: playlist.data });
    }
    // Un montaje cancelado antes del primer cuadro no necesita consultar la API.
    const task = window.setTimeout(fetchProfile, 0);
    return () => {
      window.clearTimeout(task);
      controller.abort();
    };
  }, [id, attempt, profile]);

  return { profile, error, retry: () => { setError(undefined); setAttempt(n => n + 1); } };
}
