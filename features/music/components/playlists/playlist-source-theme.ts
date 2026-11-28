const SOURCE_LABELS: Record<string, string> = {
  spotify: "Spotify",
  youtube: "YouTube",
};

/** Nombre visible según la plataforma de origen de la playlist. Las insignias de fuente son neutras. */
export function playlistSourceTheme(source: string) {
  const key = (source || "").toLowerCase();
  return { label: SOURCE_LABELS[key] ?? (source || "Playlist") };
}
