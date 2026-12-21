import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeadingProps {
  title: string;
  note?: string;
  count?: number;
  onViewAll?: () => void;
  viewAllLabel?: string;
}

export function SectionHeading({ title, note, count, onViewAll, viewAllLabel = "Ver todo" }: HeadingProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <h3 className="text-lg font-bold leading-tight tracking-tight text-fg sm:text-xl wrap-anywhere">
          {title}
          {count !== undefined && <span className="ml-2 inline-block align-middle text-sm font-medium tabular-nums tracking-normal text-fg-2">{count}</span>}
        </h3>
        {note && <p className="mt-1 text-xs leading-relaxed text-fg-2">{note}</p>}
      </div>
      {onViewAll && <Button variant="ghost" className="ui-target shrink-0 gap-1 px-2" onPress={onViewAll}>
        {viewAllLabel} <ChevronRight size={15}/>
      </Button>}
    </div>
  );
}
