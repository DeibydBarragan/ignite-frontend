import type { ArtistAction, Artist } from "../../lib/artist-catalog";

interface Props {
  artists?: Artist[];
  fallback?: string;
  onArtist: ArtistAction;
}

export function ArtistCredits({ artists, fallback, onArtist }: Props) {
  const links = artists?.length ? artists : fallback ? [{ name: fallback, artistId: undefined }] : [];
  return links.map((artist, index) => (
    <span key={artist.artistId ?? artist.name}>
      {index > 0 && ", "}
      <button type="button" className="cursor-pointer hover:text-accent hover:underline focus-visible:underline"
        onClick={(event) => { event.stopPropagation(); onArtist(artist); }}>
        {artist.name}
      </button>
    </span>
  ));
}
