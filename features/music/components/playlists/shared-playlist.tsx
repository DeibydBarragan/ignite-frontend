"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { subscribeTab } from "@/lib/tab-store";
import { httpRequest } from "@/lib/http";
import { songSchema } from "@/lib/schemas/music";
import { supabase } from "@/lib/supabase/client";
import { personalList } from "@/lib/playlist-studio";
import { usePersonal } from "../../hooks/use-personal";
import { TrackSkeletonRows } from "../music-view/track-skeleton-rows";
import { SongCard } from "../song-card";
import { details } from "./personal-card";

const schema = z.object({ name: z.string(), description: z.string(), tracks: z.array(songSchema) });
const key = STORAGE_KEYS.sharedPlaylist;
function invite() {
  const hash = location.hash;
  if (hash.startsWith("#playlist=")) return hash.slice(10);
  try { return sessionStorage.getItem(key) ?? ""; } catch { return ""; }
}

export function rememberInvite() {
  const token = invite();
  if (z.string().uuid().safeParse(token).success) {
    try { sessionStorage.setItem(key, token); } catch { /* Se podrá volver a abrir el enlace. */ }
  }
}

export function SharedPlaylist() {
  const token = useSyncExternalStore(subscribeTab, invite, () => "");
  return token ? <Reader token={token} key={token} /> : null;
}

function Reader({token}: {token: string}) {
  const [result, set] = useState<z.infer<typeof schema> | string>();
  const [attempt, retry] = useState(0);
  const [busy, wait] = useState(false);
  const { save } = usePersonal();
  const { toast } = useToast();
  const close = () => {
    try { sessionStorage.removeItem(key); } catch { /* Almacenamiento desactivado. */ }
    if (location.hash.startsWith("#playlist=")) history.replaceState(history.state, "", "#music");
    window.dispatchEvent(new Event("hashchange"));
  };
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (!z.string().uuid().safeParse(token).success) return "Enlace no válido.";
      const { data } = await supabase.auth.getSession();
      if (!data.session) return "Inicia sesión de nuevo para consultar la lista.";
      const res = await httpRequest("/api/music/playlists/shared", schema, {
        method: "POST", body: JSON.stringify({ token }), signal: controller.signal,
        headers: { Authorization: "Bearer " + data.session.access_token },
      });
      if (res.ok) return res.data;
      return res.status === 403 || res.status === 404 ? "El enlace ya no está disponible o no tienes acceso."
        : "No se pudo abrir la playlist. Comprueba que el bot esté conectado y actualizado.";
    }
    void load().catch(() => "No se pudo consultar la playlist.").then(value => {
      if (!controller.signal.aborted) set(value);
    });
    return () => controller.abort();
  }, [token, attempt]);
  const list = typeof result === "object" ? result : null;
  const copy = async () => {
    if (!list || busy) return;
    wait(true);
    try {
      if (await save(personalList(list.name, list.tracks, list.description))) {
        toast("Copia privada guardada en Playlists.", "success");
        close();
      }
    } finally { wait(false); }
  };
  return <GlassModal isOpen title={<span className="break-all">{list?.name ?? "Playlist compartida"}</span>} maxWidth="3xl" onClose={close}
    subtitle={list && "Solo lectura · " + details(list.tracks)}
    footer={list && <Button variant="solid" isLoading={busy} onPress={copy}>Guardar una copia</Button>}>
    {list ? <>
      <p className="mb-3 break-words text-sm text-fg-2">{list.description || "Playlist compartida"}</p>
      {list.tracks.map((track,i) => <SongCard key={i} row={i+1} song={track} />)}
    </> : result ? <div className="space-y-3"><p>{String(result)}</p>
      <Button onPress={() => { set(undefined); retry(n => n+1); }}>Reintentar</Button></div> : <TrackSkeletonRows />}
  </GlassModal>;
}
