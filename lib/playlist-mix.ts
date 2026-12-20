import type { Song } from "@/types/domain";
import { normalizeText } from "./saved-library";
import { songKey } from "./playlist-studio";

export type MixOptions = {
  count: number;
  variety: number;
  official: boolean;
  sameArtist: boolean;
  unique: boolean;
};

function artist(t: Song) {
  return normalizeText(t.artist).replace(/(?:\s*-\s*topic|vevo|\s+official)$/i, "").trim();
}
function title(t: Song) {
  return normalizeText(t.title).replace(/\s*[(\[](?:official|audio|video|lyrics|letra|visualizer).*?[)\]]/gi, "")
    .replace(/\s+/g, " ").trim();
}
function official(t: Song) {
  return /vevo$| - topic$|official audio|audio oficial|official music video|video oficial/i.test(t.artist + " " + t.title)
    || /vevo$| - topic$/i.test(t.artist);
}

// La canción base cuenta para el total. La variedad reduce repeticiones de intérprete.
export function rankMix(seed: Song, pool: Song[], options: MixOptions) {
  const output = [seed];
  const seen = new Set([songKey(seed)]);
  const labels = new Set([artist(seed) + "|" + title(seed)]);
  const counts = new Map([[artist(seed), 1]]);
  const candidates = pool.map((track, index) => ({
    track, artist: artist(track), key: songKey(track), label: artist(track) + "|" + title(track),
    cost: index - (options.official && official(track) ? 12 : 0),
  })).filter(t => !t.track.isLive && (options.sameArtist || t.artist !== artist(seed)));
  while (output.length < options.count) {
    let best;
    let score = Infinity;
    for (const t of candidates) {
      if (seen.has(t.key) || (options.unique && labels.has(t.label))) continue;
      const cost = t.cost + (counts.get(t.artist) ?? 0) * options.variety;
      if (cost < score) { score = cost; best = t; }
    }
    if (!best) break;
    seen.add(best.key);
    labels.add(best.label);
    counts.set(best.artist, (counts.get(best.artist) ?? 0) + 1);
    output.push(best.track);
  }
  return output;
}
