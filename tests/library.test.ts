import { expect, it } from "vitest";
import { mergeRows, orderBy, rankByPlays, readAll } from "@/lib/library-pages";
import { MOCK_SONGS } from "../e2e/fixtures/mock-data";

it("recorre mil filas incluso cuando el servidor reduce el tamaño de página", async () => {
  const rows = Array.from({length: 1000}, (_, i) => ({ id: String(i) }));
  const loaded = await readAll(async offset => ({ rows: rows.slice(offset, offset + 27), total: 1000 }));
  expect(loaded).toEqual(rows);
  expect(mergeRows(loaded, rows)).toEqual(rows);
});

it("ordena por todas las reproducciones, incluye ceros y evita doble conteo", () => {
  const songs = MOCK_SONGS.slice(0, 2).map(s => ({ ...s, category: "hits" as const }));
  const played = songs[1];
  const plays = [{ song_id: played.id, url: played.url }];
  expect(rankByPlays(songs, plays, true)[0]).toMatchObject({ id: played.id, playCount: 1 });
  expect(rankByPlays(songs, plays, false)[0].playCount).toBe(0);
  expect(orderBy("old")).toEqual({ column: "created_at", ascending: true });
  expect(orderBy("za")).toEqual({ column: "title", ascending: false });
});
