import { test, expect } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";

const song = (n: number) => ({
  ...MOCK_SONGS[0], title: "Radio " + n, artist: "Luna", id: "song" + n, url: "https://youtube.com/watch?v=radio" + n,
});
const selection = Array.from({ length: 15 }, (_, i) => song(i + 1));

test("la radio continúa sin repetir la canción actual, permite reintentar y se reinicia al resintonizar", async ({ authedPage: page }) => {
  const artistId = "UCabcdefghijklmnopqrstuv";
  let requests = 0;
  let refresh = 0;
  const cursor = "a".repeat(24);
  await page.route("**/recommendations**", route => {
    if (route.request().url().includes("force=true")) refresh++;
    return route.fulfill({ json: { source: "radio", basedOn: song(0), songs: selection } });
  });
  await page.route("**/search/artists?**", route => route.fulfill({
    json: { query: "Luna", results: [{ name: "Luna", artistId }], nextCursor: null },
  }));
  await page.route("**/artists/*/songs?**", route => {
    requests++;
    if (requests === 1) return route.fulfill({ status: 502, json: { code: "PROVIDER_ERROR" } });
    const more = new URL(route.request().url()).searchParams.has("cursor");
    return route.fulfill({ json: {
      results: (more ? [18, 19, 20] : [0, 1, 16, 17, 18]).map(song), nextCursor: more ? null : cursor,
    } });
  });
  await page.route("**/api/music/guilds/*/player", r => r.fulfill({json:{
    hasQueue:true, isPlaying:true, isPaused:false, currentTime:45, duration:215, volume:80,
    repeatMode:"off", autoplay:false, filter:null, voiceChannel:{id:"vc-1",name:"Canal General"},
    currentSong:song(0), queue:[],
  }}));
  await page.goto("/#music");
  await page.getByRole("button", { name: /^Radio en vivo/ }).click();
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(15);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(cards).toHaveCount(15);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Radio 18", { exact: true }).first()).toBeAttached();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(cards).toHaveCount(20);
  await expect(page.getByText("Fin de las recomendaciones")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const dock = page.getByRole("region", {name:"Reproductor", exact:true});
  await expect(dock).toBeVisible();
  await expect.poll(async () => {
    const last = await page.getByText("Fin de las recomendaciones").boundingBox();
    return last && last.y + last.height <= (await dock.boundingBox())!.y;
  }).toBe(true);
  expect(requests).toBe(3);
  await page.getByTitle("Sintonizar de nuevo").click();
  await expect.poll(() => refresh).toBe(1);
  await expect(cards).toHaveCount(15);
});
