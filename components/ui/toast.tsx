"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useMounted } from "@/hooks/use-mounted";
import { CheckCircle2, AlertCircle, Radio, X, Info, Loader2 } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "emit";

export interface ToastAction {
  label: string;
  onClick: () => Promise<void> | void;
  loadingLabel?: string;
  loadingMessage?: string;
  successMessage?: string;
}

export interface ToastOptions {
  action?: ToastAction;
  duration?: number;
}

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  action?: ToastAction;
  isLoading?: boolean;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const mounted = useMounted();
  const [slot, setSlot] = useState<Element | null>(null);
  useEffect(() => {
    const sync = () => {
      const slots = document.querySelectorAll("[data-modal-notices]");
      setSlot(slots.item(slots.length - 1));
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true });
    sync();
    return () => observer.disconnect();
  }, []);
  const timersRef = useRef<Record<string, NodeJS.Timeout>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const removeToast = useCallback((id: string) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "success", options?: ToastOptions) => {
      const id = "toast-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6);
      setToasts((prev) => [...prev, { id, message, type, action: options?.action }]);

      const timeoutMs = options?.duration ?? (options?.action ? 6000 : 4000);
      timersRef.current[id] = setTimeout(() => {
        removeToast(id);
      }, timeoutMs);
    },
    [removeToast]
  );

  const handleActionClick = async (t: ToastItem) => {
    if (!t.action || t.isLoading) return;

    if (timersRef.current[t.id]) {
      clearTimeout(timersRef.current[t.id]);
      delete timersRef.current[t.id];
    }

    const action = t.action;

    setToasts((prev) =>
      prev.map((item) =>
        item.id === t.id
          ? {
              ...item,
              isLoading: true,
              message: action.loadingMessage || item.message,
            }
          : item
      )
    );

    try {
      await action.onClick();
      setToasts((prev) =>
        prev.map((item) =>
          item.id === t.id
            ? {
                ...item,
                isLoading: false,
                type: "success",
                action: undefined,
                message: action.successMessage || "Acción completada con éxito.",
              }
            : item
        )
      );
      timersRef.current[t.id] = setTimeout(() => {
        removeToast(t.id);
      }, 2000);
    } catch (err: unknown) {
      const { logger } = await import("@/lib/logger");
      logger.error("[Toast action error]:", err);
      const message = err instanceof Error ? err.message : "Ocurrió un error al realizar la acción.";
      setToasts((prev) =>
        prev.map((item) =>
          item.id === t.id
            ? {
                ...item,
                isLoading: false,
                type: "error",
                action: undefined,
                message,
              }
            : item
        )
      );
      timersRef.current[t.id] = setTimeout(() => {
        removeToast(t.id);
      }, 4000);
    }
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Dentro del diálogo activo, los avisos reservan espacio y respetan el foco. */}
      {mounted && toasts.length > 0 &&
        createPortal(
          <div className={slot ? "grid gap-2" :
            "fixed top-20 right-4 sm:right-6 z-(--z-toast) flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"}>
            {toasts.map((t) => {
              let icon = <CheckCircle2 size={16} strokeWidth={1.5} className="text-positive shrink-0" />;

              if (t.isLoading) {
                icon = <Loader2 size={16} strokeWidth={1.5} className="text-fg-2 animate-spin shrink-0" />;
              } else if (t.type === "error") {
                icon = <AlertCircle size={16} strokeWidth={1.5} className="text-danger shrink-0" />;
              } else if (t.type === "info") {
                icon = <Info size={16} strokeWidth={1.5} className="text-fg-2 shrink-0" />;
              } else if (t.type === "emit") {
                icon = <Radio size={16} strokeWidth={1.5} className="text-accent shrink-0" />;
              }

              return (
                <div
                  key={t.id}
                  role={t.type === "error" ? "alert" : "status"}
                  className="glass-panel pointer-events-auto p-2.5 flex items-center justify-between gap-3 text-xs text-fg glass-modal-enter"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {icon}
                    <span className="font-medium leading-relaxed wrap-anywhere">{t.message}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {t.action && (
                      <button
                        onClick={() => handleActionClick(t)}
                        disabled={t.isLoading}
                        className={`glass-btn h-7 px-2.5 text-xs flex items-center gap-1.5 ${
                          t.isLoading ? "text-fg-2" : "text-fg"
                        }`}
                      >
                        {t.isLoading ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            <span>{t.action.loadingLabel || "Deshaciendo..."}</span>
                          </>
                        ) : (
                          <span>{t.action.label}</span>
                        )}
                      </button>
                    )}
                    {!t.isLoading && (
                      <button
                        aria-label="Cerrar aviso"
                        onClick={() => removeToast(t.id)}
                        className="p-1 rounded-md text-fg-3 hover:text-fg transition-colors"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>,
          slot ?? document.body
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Fallback si no está dentro de ToastProvider
    return {
      toast: (msg: string) => {
        import("@/lib/logger").then(({ logger }) => logger.info("[Toast fallback]:", msg)).catch(() => {});
      },
    };
  }
  return context;
}
