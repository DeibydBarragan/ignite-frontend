"use client";

import { Slider, type SliderProps } from "./slider";

type Props = SliderProps & { label: string; unit: "%" | "s" | "×" };

export function AudioSlider({ label, unit, value, ...props }: Props) {
  const display = unit === "×" ? value.toFixed(1).replace(".", ",") : value;
  return <label className="block min-w-0">
    <span className="flex items-center justify-between gap-2 text-xs font-medium text-fg-2">
      {label}
      <span className="shrink-0 tabular-nums text-fg">{display}{unit === "s" ? " s" : unit}</span>
    </span>
    <Slider {...props} ariaLabel={label} value={value} />
  </label>;
}

export function VoiceSliders({pitch, rate, onPitchChange, onRateChange}: {
  pitch: number;
  rate: number;
  onPitchChange?: (value: number) => void;
  onRateChange?: (value: number) => void;
}) {
  return <>
    <AudioSlider label="Tono" unit="×" min={0.6} max={1.6} step={0.1} value={pitch} onChange={n => onPitchChange?.(n)} />
    <AudioSlider label="Velocidad" unit="×" min={0.6} max={1.6} step={0.1} value={rate} onChange={n => onRateChange?.(n)} />
  </>;
}
