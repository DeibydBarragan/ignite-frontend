"use client";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
type Variant = "glass" | "solid" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant | "danger-soft" | "outline"; size?: Size | "icon";
  isLoading?: boolean; isDisabled?: boolean; isIconOnly?: boolean;
  onPress?: () => void;
}
const V: Record<string, string> = {
  glass: "glass-btn text-fg",
  solid: "bg-accent hover:bg-accent-hover text-accent-ink",
  ghost: "text-fg-2 hover:bg-raised hover:text-fg",
  danger: "bg-rose-600 hover:bg-rose-500 text-white",
  "danger-soft": "bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20",
  outline: "glass-btn text-fg",
};
const S: Record<string, string> = { sm: "h-8 px-3 text-xs rounded-lg", md: "h-10 px-4 text-sm rounded-lg", lg: "h-12 px-6 text-sm rounded-xl", icon: "h-8 w-8 rounded-lg p-0" };
export function Button({ variant = "glass", size = "sm", isLoading, isDisabled, isIconOnly, onPress, onClick, className = "", children, disabled, type, ...rest }: ButtonProps) {
  const d = disabled ?? isDisabled ?? isLoading ?? false;
  const sz = isIconOnly ? "icon" : size;
  const handleClick = onPress ?? onClick;
  return <button {...rest} type={type ?? "button"} disabled={d} onClick={handleClick} className={`inline-flex items-center justify-center gap-1.5 font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${V[variant] ?? V.glass} ${S[sz]} ${className}`}>{isLoading ? <Loader2 size={14} className="animate-spin" /> : null}{children}</button>;
}
