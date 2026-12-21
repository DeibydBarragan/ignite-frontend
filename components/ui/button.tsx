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
  solid: "bg-accent enabled:hover:bg-accent-hover text-accent-ink",
  ghost: "text-fg-2 enabled:hover:bg-raised enabled:hover:text-fg",
  danger: "bg-danger text-white dark:text-black enabled:hover:brightness-95",
  "danger-soft": "bg-danger/10 text-danger border border-danger/20 enabled:hover:bg-danger/15",
  outline: "border border-line bg-transparent text-fg enabled:hover:bg-raised",
};
const S: Record<string, string> = { sm: "h-8 px-3 text-xs rounded-lg", md: "h-10 px-4 text-sm rounded-lg", lg: "h-12 px-6 text-sm rounded-xl", icon: "h-8 w-8 rounded-lg p-0" };
export function Button({ variant = "glass", size = "sm", isLoading, isDisabled, isIconOnly, onPress, onClick, className = "", children, disabled, type, ...rest }: ButtonProps) {
  const d = Boolean(disabled || isDisabled || isLoading);
  const sz = isIconOnly ? "icon" : size;
  const handleClick = onPress ?? onClick;
  return (
    <button {...rest} type={type ?? "button"} disabled={d} aria-busy={isLoading || undefined}
      onClick={handleClick}
      className={`ui-button inline-flex items-center justify-center gap-1.5 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${V[variant]} ${S[sz]} ${className}`}>
      {isLoading && <Loader2 aria-hidden="true" size={15} className="shrink-0 animate-spin" />}
      {children}
    </button>
  );
}
