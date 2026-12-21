"use client";

import { type ChangeEvent } from "react";

export interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  disabled = false,
  className = "",
  ariaLabel = "Control deslizante",
}: SliderProps) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value));
  };

  const percentage = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  return (
    <span className={`relative flex items-center w-full min-w-0 touch-pan-y select-none ${className}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={handleChange}
        aria-label={ariaLabel}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        className="ui-range w-full h-8 rounded-full appearance-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={{
          backgroundImage: `linear-gradient(to right, var(--accent) ${percentage}%, color-mix(in srgb, var(--fg) 15%, transparent) ${percentage}%)`,
        }}
      />
    </span>
  );
}
