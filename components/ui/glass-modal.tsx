"use client";

import { useEffect, useCallback, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { X } from "lucide-react";

export interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
  className?: string;
  isDismissable?: boolean;
}

const MAX_WIDTH_MAP = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function GlassModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  maxWidth = "md",
  className = "",
  isDismissable = true,
}: GlassModalProps) {
  const titleId = useId();
  const mounted = useMounted();
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const dismissableRef = useRef(isDismissable);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    dismissableRef.current = isDismissable;
  }, [onClose, isDismissable]);

  const handleClose = useCallback(() => {
    if (dismissableRef.current) {
      onCloseRef.current();
    }
  }, []);

  // Focus trap & Escape listener
  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const timer = setTimeout(() => {
      if (!modalRef.current) return;
      const focusables = modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0]?.focus();
      } else {
        modalRef.current.focus();
      }
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (!dialogs[dialogs.length - 1]?.contains(modalRef.current)) return;
      if (e.defaultPrevented) return;
      if (e.key === "Escape" && dismissableRef.current) {
        e.stopPropagation();
        handleClose();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusables = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveElementRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, handleClose]);

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-(--z-modal)"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <div
        className="fixed inset-0 glass-backdrop"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="fixed inset-0 z-10 flex items-center justify-center p-4 overflow-y-auto pointer-events-none">
        <div
          ref={modalRef}
          tabIndex={-1}
          className={`w-full ${MAX_WIDTH_MAP[maxWidth]} max-h-[calc(100dvh-3rem)] my-auto shrink-0 glass-modal-panel glass-modal-enter p-4 sm:p-6 flex flex-col pointer-events-auto relative outline-none ${className}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            isIconOnly
            isDisabled={!isDismissable}
            size="sm"
            variant="ghost"
            aria-label="Cerrar ventana"
            className="absolute top-2 right-2 sm:top-4 sm:right-4 h-8 w-8 text-fg-3 hover:text-fg hover:bg-raised shrink-0 z-20"
            onPress={handleClose}
          >
            <X size={17} />
          </Button>

          {title && (
            <div className="flex items-start gap-3 border-b border-line pb-3 mb-4 pr-9">
              {icon && (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <h3
                  id={titleId}
                  className="text-lg font-semibold leading-tight text-fg wrap-anywhere"
                >
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-fg-2 mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar pr-1 -mr-1 text-sm py-[1px]">
            {children}
          </div>

          <div data-modal-notices="" className="max-h-[22dvh] overflow-y-auto empty:hidden mt-2 shrink-0" />
          {footer && (
            <div className="border-t border-line pt-3 mt-4 flex flex-wrap items-center justify-end gap-2 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
