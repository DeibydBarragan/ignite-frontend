import { CoverImage } from "@/components/ui/cover-image";
import type { Release } from "../../lib/artist-catalog";
import type { Navigate } from "./catalog-navigation";
import { RELEASE_GRID } from "./artist-skeletons";

export function Releases({ items, open }: { items: Release[]; open: Navigate }) {
  return (
    <div className={RELEASE_GRID}>
      {items.map(release => (
        <button type="button" key={release.albumId} onClick={() => open({ type: "album", release })}
          aria-label={`Abrir ${release.title}${release.year ? ", " + release.year : ""}`}
          className="group min-w-0 scroll-mt-28 scroll-mb-52 cursor-pointer rounded-lg text-left focus-visible:outline-accent">
          <CoverImage className="mb-2 aspect-square w-full rounded-lg" src={release.cover} alt={release.title}
            imgClassName="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
          <span className="block truncate text-sm font-semibold text-fg group-hover:text-accent">{release.title}</span>
          <span className="block truncate text-xs text-fg-2">
            {[release.year, release.artists.map(credit => credit.name).join(", ")].filter(Boolean).join(" · ")}
          </span>
        </button>
      ))}
    </div>
  );
}
