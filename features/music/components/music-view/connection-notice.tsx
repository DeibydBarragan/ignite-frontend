import { CloudOff, LoaderCircle } from "lucide-react";
import type { ConnectionState } from "@/types/auth";

export function ConnectionNotice({ state }: { state: ConnectionState }) {
  const loading = state === "connecting" || state === "retrying";
  const label = {
    connecting: "Conectando al bot…", retrying: "Reconectando…", connected: "Conectado",
    empty: "El bot no tiene servidores disponibles.", unknown: "No se pudo conectar con el servicio.",
    tunnel: "El túnel de música no responde.", offline: "No hay un bot conectado.",
  }[state];
  return (
    <div role="status" className="flex items-center gap-2 rounded-lg bg-raised px-3 py-2 text-xs text-fg-2">
      {loading ? <LoaderCircle className="shrink-0 motion-safe:animate-spin" size={16}/> : <CloudOff className="shrink-0" size={16}/>}
      <span><strong className="text-fg">{label}</strong> Favoritos y playlists disponibles.
        {!loading && <span className="hidden sm:inline"> Reintentando la conexión.</span>}</span>
    </div>
  );
}
