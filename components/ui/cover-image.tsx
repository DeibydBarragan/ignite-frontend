"use client";

import { useState } from "react";
import Image from "next/image";
import { Disc3 } from "lucide-react";

export interface CoverImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  iconSize?: number;
  priority?: boolean;
  sizes?: string;
  unoptimized?: boolean;
}

const ALLOWED_OPTIMIZED_HOSTS = new Set([
  "images.unsplash.com",
  "cdn.discordapp.com",
  "i.scdn.co",
  "mosaic.scdn.co",
  "image-cdn-ak.spotifycdn.com",
  "image-cdn-fa.spotifycdn.com",
]);

function isUnoptimizedUrl(url: string): boolean {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return true;
  try {
    const parsed = new URL(url);
    // YouTube CDN bloquea y limita con HTTP 429 (Too Many Requests) cuando el servidor de
    // Next.js/Vercel intenta optimizar múltiples carátulas en paralelo.
    // Al marcarlo unoptimized, el navegador descarga la imagen directamente desde la CDN de Google.
    if (
      parsed.hostname.endsWith(".ytimg.com") ||
      parsed.hostname === "img.youtube.com" ||
      parsed.hostname.endsWith(".ggpht.com")
    ) {
      return true;
    }
    return !ALLOWED_OPTIMIZED_HOSTS.has(parsed.hostname);
  } catch {
    return true;
  }
}

/**
 * Las miniaturas hqdefault, sddefault y default de YouTube son 4:3 y traen franjas negras
 * dibujadas (12.5 % arriba y abajo) alrededor del video 16:9. Se recortan con un zoom.
 */
function hasBakedBars(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith(".ytimg.com") && /\/(hq|sd)?default(_live)?\.jpg$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function CoverImage(props: CoverImageProps) {
  return <CoverImageInner key={props.src ?? "empty"} {...props} />;
}

function CoverImageInner({
  src,
  alt,
  className = "",
  imgClassName = "",
  iconSize = 18,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px",
  unoptimized,
}: CoverImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const safeSrc = src?.trim() ?? "";
  const showPlaceholder = !safeSrc || failed || !loaded;
  const cropBars = safeSrc ? hasBakedBars(safeSrc) : false;

  return (
    <div className={`relative overflow-hidden bg-raised ${className}`}>
      {showPlaceholder && (
        <div className="absolute inset-0 flex items-center justify-center bg-raised z-0">
          <Disc3 size={iconSize} strokeWidth={1.5} className="text-fg-3 shrink-0" />
          <div className="absolute inset-0 ignite-shimmer opacity-15 pointer-events-none" />
        </div>
      )}
      {safeSrc && !failed && (
        <Image
          src={safeSrc}
          alt={alt || "Carátula"}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={unoptimized ?? isUnoptimizedUrl(safeSrc)}
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-opacity duration-150 relative z-10 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${cropBars ? "scale-[1.34]" : ""} ${imgClassName}`}
        />
      )}
    </div>
  );
}
