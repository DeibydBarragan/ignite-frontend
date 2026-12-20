"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { useToast } from "@/components/ui/toast";
import { usePersonal } from "../../hooks/use-personal";
import { httpRequest } from "@/lib/http";
import { songSchema } from "@/lib/schemas/music";
import { igniteApi, musicUrl } from "@/lib/ignite-api";
import { rankMix, type MixOptions } from "@/lib/playlist-mix";
import { personalList, videoId } from "@/lib/playlist-studio";
import type { Song } from "@/types/domain";
import { details } from "./personal-card";

async function generate(seed: Song, options: MixOptions, signal: AbortSignal) {
  let id = videoId(seed.url);
  if (!id) {
    const matches = await igniteApi.searchVideos((seed.artist + " " + seed.title).slice(0,100), 3);
    id = matches.map(s => videoId(s.url)).find(Boolean) ?? "";
  }
  const pool: Song[] = [];
  const visited = new Set<string>();
  let mix = [seed];
  while (id && visited.size < 4 && !signal.aborted) {
    visited.add(id);
    const response = await httpRequest(musicUrl("playlists/mix/" + id), z.object({ tracks: z.array(songSchema) }), { signal });
    if (!response.ok) break;
    pool.push(...response.data.tracks);
    mix = rankMix(seed, pool, options);
    if (mix.length >= options.count) break;
    id = [...mix.slice(1), ...pool].map(s => videoId(s.url)).find(next => next && !visited.has(next)) ?? "";
  }
  return mix;
}

export function GeneratePlaylist({song, close}: {song: Song; close: () => void}) {
  const [options, set] = useState<MixOptions>({ count: 30, variety: 30, unique: true, official: true, sameArtist: false });
  const [name, rename] = useState(("Mix de " + song.title).slice(0,100));
  const [preview, show] = useState<Song[]>();
  const [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const { toast } = useToast();
  const { save } = usePersonal();
  async function submit() {
    if (busy) return;
    wait(true);
    const request = new AbortController();
    controller.current = request;
    try {
      if (preview) {
        if (await save(personalList(name, preview))) {
          toast("Playlist guardada en Mis playlists.", "success");
          close();
        }
        return;
      }
      const tracks = await generate(song, options, request.signal);
      if (request.signal.aborted) return;
      if (tracks.length < 2) toast("No hay suficientes recomendaciones. Revisa los filtros o la conexión del bot.", "error");
      else show(tracks);
    } finally { wait(false); }
  }
  return <GlassModal isOpen onClose={close} title="Crear playlist desde esta canción" maxWidth="lg"
    subtitle={song.title + " · " + song.artist}
    footer={<div className="flex w-full flex-wrap justify-end gap-2">
      {preview && <Button isDisabled={busy} onPress={() => show(undefined)}>Cambiar opciones</Button>}
      <Button variant="solid" isDisabled={busy || !name.trim()} isLoading={busy} onPress={submit}>
        {preview ? "Guardar playlist" : "Generar playlist"}</Button>
    </div>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-4 text-sm">
      <label>Nombre<input className="glass-input mt-1 h-9 w-full px-3" maxLength={100} value={name}
        onChange={e => rename(e.target.value)} /></label>
      {preview ? <>
        <p>{details(preview)}{preview.length < options.count && " · Resultado parcial según disponibilidad"}</p>
        <ol className="space-y-2">{preview.map((t,i) => <li className="truncate" key={t.url}>{i+1}. {t.title} · {t.artist}</li>)}</ol>
      </> : <>
        <label className="flex items-center justify-between">Cantidad con canción base
          <select className="rounded-lg border border-line bg-raised p-2" value={options.count}
            onChange={e => set({...options, count:Number(e.target.value)})}>
            {[10,20,30,50].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>Variedad de artistas
          <input type="range" min={0} max={100} value={options.variety} className="mt-2 block w-full accent-accent"
            onChange={e => set({...options, variety:Number(e.target.value)})} />
          <span className="flex justify-between text-xs text-fg-2"><span>Similar</span><span>Diversa</span></span>
        </label>
        {(["unique","official","sameArtist"] as const).map(key => <label className="flex items-center gap-2" key={key}>
          <input type="checkbox" checked={options[key]} className="accent-accent"
            onChange={e => set({...options,[key]:e.target.checked})} />
          {{unique:"Evitar versiones repetidas",official:"Priorizar audio oficial",sameArtist:"Incluir canciones del mismo artista"}[key]}
        </label>)}
        <p className="text-xs text-fg-2">Ignite usa recomendaciones de YouTube y estima las versiones oficiales por el título y el canal. Podrás revisar la selección antes de guardarla.</p>
      </>}
    </fieldset>
  </GlassModal>;
}
