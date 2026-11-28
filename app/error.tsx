"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { logger } from "@/lib/logger";
import { Button } from "@/components/ui/button";

export interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    logger.error("Global application boundary caught error:", error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-panel max-w-md w-full p-6 sm:p-8 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-danger/10 text-danger flex items-center justify-center">
          <AlertTriangle size={24} strokeWidth={1.5} />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-medium text-fg">Ha ocurrido un problema inesperado</h1>
          <p className="text-xs text-fg-2">
            {error.message || "Error interno de la aplicación. Por favor, reintenta la operación."}
          </p>
        </div>
        {error.digest && (
          <code className="text-xs font-mono tabular-nums px-2 py-1 rounded-md bg-raised text-fg-3">
            Código: {error.digest}
          </code>
        )}
        <Button variant="solid" onClick={() => reset()} className="mt-2 flex items-center gap-2">
          <RefreshCw size={16} strokeWidth={1.5} />
          <span>Reintentar</span>
        </Button>
      </div>
    </main>
  );
}
