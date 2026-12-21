"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

export interface PopoverProps {
  isOpen: boolean;
  onClose: () => void;
  /** Contenedor del botón que abre el panel. El panel se coloca debajo de él. */
  anchor: RefObject<HTMLElement | null>;
  /** Nombre accesible del panel. */
  label: string;
  align?: "start" | "end";
  /** En pantallas angostas ocupa el ancho de la pantalla bajo la barra (por defecto). Con `false` queda bajo su botón. */
  sheetOnMobile?: boolean;
  className?: string;
  children: ReactNode;
}

const MOBILE_QUERY = "(max-width: 767px)";
const GAP = 8;
const EDGE = 12;

/**
 * Panel flotante bajo un botón. Va en un portal al `body` con posición fija: dentro de una barra con
 * `backdrop-filter` el vidrio del panel no vería la página, y un `fixed` solo cubriría la barra.
 * En pantallas angostas ocupa el ancho de la pantalla justo debajo de la barra.
 * Se cierra con Escape, al tocar fuera o al cambiar el tamaño de la ventana, y devuelve el foco.
 */
export function Popover({
  isOpen,
  onClose,
  anchor,
  label,
  align = "end",
  sheetOnMobile = true,
  className = "",
  children,
}: PopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const close = useEffectEvent(onClose);

  // Ref con callback: coloca el panel al montarlo, midiendo el contenedor del botón (sin estado de React).
  const place = (el: HTMLDivElement | null) => {
    panelRef.current = el;
    const anchorEl = anchor.current;
    if (!el || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    if (sheetOnMobile && window.matchMedia(MOBILE_QUERY).matches) {
      const barBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? rect.bottom;
      el.style.top = `${barBottom + GAP}px`;
      el.style.left = `${EDGE}px`;
      el.style.right = `${EDGE}px`;
      return;
    }
    el.style.top = `${rect.bottom + GAP}px`;
    if (align === "end") {
      el.style.right = `${Math.max(EDGE, window.innerWidth - rect.right)}px`;
    } else {
      el.style.left = `${Math.max(EDGE, rect.left)}px`;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    previousFocus.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (anchor.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      close();
    };
    const handleResize = () => close();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("pointerdown", handlePointerDown);
      previousFocus.current?.focus?.();
    };
  }, [isOpen, anchor]);

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={place}
      role="dialog"
      aria-label={label}
      className={`glass-dropdown ui-popover fixed z-(--z-popover) p-2 glass-modal-enter ${className}`}
    >
      {children}
    </div>,
    document.body
  );
}
