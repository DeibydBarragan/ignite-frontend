import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { catalogLoaders } from "../../hooks/use-artist-search";
import { usePagedSearch } from "../../hooks/use-paged-search";
import { filterCatalog, type Profile, type Release, type ArtistAction } from "../../lib/artist-catalog";
import { Releases } from "./releases";
import type { Navigate } from "./catalog-navigation";

type Props = { profile: Profile; open: Navigate };

function releases(profile: Profile, extra: Release[] = []) {
  const preview = [...(profile.albums?.results ?? []), ...(profile.singles?.results ?? [])];
  if (profile.latest) preview.push(profile.latest);
  return filterCatalog(preview, extra, "").sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
}

export function recentReleases(profile: Profile) {
  if (profile.latest) return [profile.latest];
  const items = releases(profile);
  const year = items[0]?.year;
  return items.filter(item => year && item.year === year);
}

export function NewReleases({profile, open, recent}: Props & {recent: Release[]}) {
  const year = recent[0]?.year;
  if (!recent.length) return null;
  return <section className="min-w-0 space-y-3">
    <h3 className="text-lg font-semibold">{profile.latest ? "Último lanzamiento" : "Lanzamientos de " + year}</h3>
    <div className="flex snap-x gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-2 xl:grid-cols-3">
      {recent.map(item => <button type="button" key={item.albumId} aria-label={"Ver lanzamiento " + item.title}
        onClick={() => open({ type: "album", release: item })}
        className="flex w-60 min-w-0 shrink-0 snap-start lg:w-full items-center gap-3 rounded-xl bg-raised p-2 text-left hover:text-accent">
        <CoverImage src={item.cover} alt="" sizes="56px" className="size-14 shrink-0 rounded-lg" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{item.title}</span>
          <span className="text-xs text-fg-2">{profile.latest && item.year && item.year + " · "}{item.kind === "album" ? "Álbum" : "Sencillo o EP"}</span>
        </span>
      </button>)}
    </div>
  </section>;
}

function AllReleases({profile, open}: Props) {
  const id = profile.artist.artistId;
  const albums = usePagedSearch<Release>(id, !!profile.albums?.canExpand, catalogLoaders.albums, true);
  const singles = usePagedSearch<Release>(id, !!profile.singles?.canExpand, catalogLoaders.singles, true);
  const items = releases(profile, [...albums.results, ...singles.results]);
  const pages = [albums.progress, singles.progress];
  const pending = pages.some(page => page.pending);
  const errors = pages.filter(page => page.error);
  const more = pages.filter(page => page.hasMore);
  return <div className="space-y-4">
    <Releases items={items} open={open} />
    <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-fg-2" role="status">
      {pending ? "Cargando discografía…" : errors.length ? "No se pudo cargar parte del catálogo." :
        items.length + (items.length === 1 ? " lanzamiento" : " lanzamientos")}
      {!!(errors.length || more.length) && <Button isDisabled={pending}
        onPress={() => (errors.length ? errors : more).forEach(page => page.loadMore())}>
        {errors.length ? "Reintentar" : "Cargar más lanzamientos"}
      </Button>}
    </div>
  </div>;
}

export function Discography({profile, open, children}: Props & {children: ReactNode}) {
  const [expanded, toggle] = useState(false);
  if (!profile.albums && !profile.singles) return null;
  return <section className="space-y-5">
    <Button aria-expanded={expanded} onPress={() => toggle(!expanded)}>
      {expanded ? "Volver al resumen" : "Discografía completa"}
    </Button>
    {expanded ? <AllReleases profile={profile} open={open} /> : children}
  </section>;
}

export function Connections({profile, open, onArtist}: Props & {onArtist: ArtistAction}) {
  return <>
    {!!profile.appearances?.length && <section className="space-y-3">
      <h3 className="text-lg font-semibold">Aparece en</h3>
      <Releases items={profile.appearances} open={open} />
    </section>}
    {!!profile.related?.length && <section className="space-y-3">
      <h3 className="text-lg font-semibold">Artistas relacionados</h3>
      <div className="flex snap-x gap-4 overflow-x-auto pb-3">
        {profile.related.map(a => <button type="button" key={a.artistId} onClick={() => onArtist(a)}
          aria-label={"Ver perfil de " + a.name}
          className="w-28 shrink-0 snap-start space-y-2 text-sm font-medium hover:text-accent">
          <CoverImage src={a.image} alt="" sizes="112px" className="aspect-square w-full rounded-full!" />
          <span className="block truncate">{a.name}</span>
        </button>)}
      </div>
    </section>}
  </>;
}
