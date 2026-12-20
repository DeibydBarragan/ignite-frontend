export const accents = [
  {id:"green", title:"Verde Ignite", color:"#1ed760"},
  {id:"blue", title:"Azul", color:"#6bb5ff"},
  {id:"violet", title:"Violeta", color:"#bd9aff"},
  {id:"red", title:"Rojo", color:"#ff8188"},
  {id:"orange", title:"Naranja", color:"#ff9e55"},
  {id:"yellow", title:"Amarillo", color:"#fada55"},
  {id:"neutral", title:"Monocromo", color:"#e4e4e7"},
] as const;

// Agrupar tonos próximos reduce el efecto del ruido y de las bandas negras de YouTube.
export function dominantColor(pixels: Uint8ClampedArray): string | null {
  const bins = new Map<number, { weight: number; r: number; g: number; b: number; count: number }>();
  let opaque = false;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (pixels[i + 3] < 128) continue;
    opaque = true;
    const high = Math.max(r,g,b), low = Math.min(r,g,b);
    if (high < 26 || low > 232) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = bins.get(key) ?? { weight:0, r:0, g:0, b:0, count:0 };
    bin.weight += 1 + (high - low) / 55;
    bin.r += r;
    bin.g += g;
    bin.b += b;
    bin.count++;
    bins.set(key, bin);
  }
  const best = [...bins.values()].sort((a,b) => b.weight - a.weight)[0];
  if (!best) return opaque ? "rgb(128 128 128)" : null;
  return "rgb(" + [best.r,best.g,best.b].map(c => Math.round(c / best.count)).join(" ") + ")";
}
