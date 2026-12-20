import { z } from "zod";

export const dictionarySchema = z.array(z.object({
  word: z.string().trim().min(1).max(48),
  spoken: z.string().trim().min(1).max(80),
})).max(60);
export type Dictionary = z.infer<typeof dictionarySchema>;
const normalize = (text: string) => text.normalize("NFC").toLocaleLowerCase("es");

export function upsertWord(entries: Dictionary, word: string, spoken: string) {
  const next = entries.filter(entry => normalize(entry.word) !== normalize(word.trim()));
  return dictionarySchema.safeParse([{ word, spoken }, ...next]);
}

// Una única pasada evita que la pronunciación de otra regla se sustituya de nuevo.
export function pronounce(text: string, entries: Dictionary) {
  if (!entries.length) return text;
  const map = new Map(entries.map(({ word, spoken }) => [normalize(word), spoken]));
  const terms = [...map.keys()].sort((a, b) => b.length - a.length)
    .map(word => word.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&")).join("|");
  const boundary = "[\\p{L}\\p{N}\\p{M}_]";
  const regex = new RegExp("https?://\\S+|(?<!" + boundary + ")(" + terms + ")(?!" + boundary + ")", "giu");
  return text.normalize("NFC").replace(regex, (match, word?: string) =>
    word ? map.get(normalize(word)) ?? match : match);
}
