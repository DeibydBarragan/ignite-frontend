"use client";

export interface LiveEqualizerProps {
  isPlaying?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  variant?: "spotify" | "purple" | "gradient" | "monochrome";
  className?: string;
  title?: string;
}

export function LiveEqualizer({
  isPlaying = true,
  size = "sm",
  variant = "spotify",
  className = "",
  title,
}: LiveEqualizerProps) {
  const config = {
    xs: { height: "h-2.5", barWidth: "w-[2px]", gap: "gap-[1.5px]", barCount: 3 },
    sm: { height: "h-3.5", barWidth: "w-[2.5px]", gap: "gap-[2px]", barCount: 4 },
    md: { height: "h-5", barWidth: "w-[3px]", gap: "gap-[2.5px]", barCount: 4 },
    lg: { height: "h-7", barWidth: "w-[4px]", gap: "gap-[3px]", barCount: 5 },
  }[size];

  // Solo acento verde y neutros. Sin brillos: el color lo da la variante.
  const getBarColor = (index: number) => {
    if (!isPlaying) return "bg-fg-3";
    if (variant === "purple") return "bg-fg-2";
    if (variant === "gradient") return index % 2 === 0 ? "bg-accent" : "bg-fg-2";
    if (variant === "monochrome") return "bg-fg";
    return "bg-accent";
  };

  const animClasses = ["ignite-eq-1", "ignite-eq-2", "ignite-eq-3", "ignite-eq-4", "cover-eq-5"];

  return (
    <div
      className={`inline-flex items-end ${config.gap} ${config.height} justify-center shrink-0 select-none ${className}`}
      title={title || (isPlaying ? "Sonando ahora en Discord" : "En pausa")}
      aria-label={isPlaying ? "Audio en reproducción" : "Audio pausado"}
    >
      {Array.from({ length: config.barCount }).map((_, i) => (
        <span
          key={i}
          className={`${config.barWidth} h-full rounded-full ${getBarColor(i)} ${
            isPlaying ? animClasses[i % animClasses.length] : "scale-y-[0.25] opacity-40"
          } transition-transform duration-200`}
        />
      ))}
    </div>
  );
}
