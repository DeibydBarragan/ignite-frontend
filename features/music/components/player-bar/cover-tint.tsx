"use client";

import { useEffect, useState } from "react";
import { dominantColor } from "@/lib/appearance";
import { useSaved } from "@/context/saved-library-context";

function Palette({ src }: { src: string }) {
  const [color, setColor] = useState<string | null>(null);
  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 32;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      try {
        ctx.drawImage(image, 0, 0, 32, 32);
        setColor(dominantColor(ctx.getImageData(0, 0, 32, 32).data));
      } catch { /* Si el proveedor bloquea la lectura, conservar el tinte difuminado. */ }
    };
    image.src = src;
    return () => { image.onload = null; };
  }, [src]);
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
    {color ? <span data-cover-color={color} className="dock-color absolute inset-0"
      style={{ backgroundImage: "linear-gradient(115deg, " + color + ", transparent 76%)" }} /> :
      <span className="dock-tint" style={{ backgroundImage: "url(" + JSON.stringify(src) + ")" }} />}
  </span>;
}

export function CoverTint({ src }: { src: string }) {
  const { prefs } = useSaved();
  if (prefs.dynamicColor === false || !/^(https?:\/\/|\/(?!\/))/.test(src)) return null;
  return <Palette key={src} src={src} />;
}
