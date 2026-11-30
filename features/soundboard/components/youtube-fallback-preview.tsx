import { CoverImage } from "@/components/ui/cover-image";
import { Skeleton } from "@/components/ui/skeleton";

export function YoutubeFallbackPreview({ videoId, preparing }: { videoId: string; preparing: boolean }) {
  return <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
    {preparing ? (
      <div role="status" aria-label="Preparando el video para vista previa" className="absolute inset-0 flex flex-col justify-between bg-raised p-5">
        <Skeleton className="h-5 w-2/5 rounded-md" />
        <Skeleton className="mx-auto h-12 w-12 rounded-full" />
        <Skeleton className="h-2 w-full rounded-md" />
      </div>
    ) : (
      <>
        <CoverImage src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="Miniatura del video" sizes="480px" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/10" />
      </>
    )}
  </div>;
}
