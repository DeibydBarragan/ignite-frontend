import { ArrowDown, LoaderCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  pending: boolean;
  error: boolean;
  status: string;
  loaded?: number;
  total?: number;
  retryLabel?: string;
  onLoad?: () => void;
};

export function PageProgress({ pending, error, status, loaded, total, retryLabel = "Reintentar", onLoad }: Props) {
  return (
    <div className="flex min-h-16 flex-col items-center justify-center gap-2 py-4 text-center text-xs text-fg-2">
      <span role="status" aria-atomic="true" className="flex items-center gap-2 tabular-nums">
        {pending && <LoaderCircle className="text-accent motion-safe:animate-spin" size={16}/>}
        {status}
      </span>
      {total !== undefined && loaded !== undefined && total > loaded && !error && (
        <div aria-hidden="true" className="h-1 w-32 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-accent motion-safe:transition-[width]" style={{width: `${100 * loaded / total}%`}} />
        </div>
      )}
      {onLoad && !pending && (
        <Button className="ui-target" size="md" onPress={onLoad}>
          {error ? <RotateCw size={15} /> : <ArrowDown size={15} />}
          {error ? retryLabel : "Cargar más"}
        </Button>
      )}
    </div>
  );
}
