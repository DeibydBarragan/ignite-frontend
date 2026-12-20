"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface InstallEvent extends Event { prompt(): Promise<unknown> }
type Status = { prompt?: InstallEvent; installed?: boolean; update?: ServiceWorker };
const initial: Status = {};
let status = initial;
const listeners = new Set<() => void>();
function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => { listeners.delete(callback); };
}
function publish(patch: Status) {
  status = { ...status, ...patch };
  listeners.forEach(fn => fn());
}

export function AppLifecycle() {
  useEffect(() => {
    const installed = () => publish({ installed: true, prompt: undefined });
    const prompt = (event: Event) => {
      event.preventDefault();
      publish({ prompt: event as InstallEvent });
    };
    if (matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && navigator.standalone)) installed();
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    const controller = new AbortController();
    const { signal } = controller;
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const version = process.env.NEXT_PUBLIC_IGNITE_REVISION || "1";
      void navigator.serviceWorker.register("/sw.js?v=" + encodeURIComponent(version), {updateViaCache:"none"})
        .then(reg => {
          if (signal.aborted) return;
          const watch = () => {
            const worker = reg.installing;
            if (reg.waiting && reg.active) publish({ update: reg.waiting });
            worker?.addEventListener("statechange", () => {
              if (worker.state === "installed" && reg.active) publish({ update: worker });
            }, { signal });
          };
          watch();
          reg.addEventListener("updatefound", watch, { signal });
          navigator.serviceWorker.addEventListener("controllerchange", () => publish({update:undefined}), {signal});
        }).catch(() => { /* La aplicación web funciona también sin caché local. */ });
    }
    return () => {
      controller.abort();
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return null;
}

export function InstallApp() {
  const { installed, prompt, update } = useSyncExternalStore(subscribe, () => status, () => initial);
  const [help, setHelp] = useState(false);
  function install() {
    if (!prompt) return setHelp(!help);
    publish({prompt:undefined});
    void prompt.prompt().catch(() => setHelp(true));
  }
  function activate() {
    if (!update) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), {once:true});
    update.postMessage("ACTIVAR");
  }
  return <section className="space-y-2 border-t border-line pt-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-semibold">Ignite Music</span>
      {installed ? <span className="text-xs text-fg-2">Aplicación instalada</span> :
        <Button onPress={install}><Download size={14} />Instalar aplicación</Button>}
    </div>
    {help && !installed && <p role="status" className="text-xs leading-relaxed text-fg-2">
      En Safari, usa Compartir y «Añadir a pantalla de inicio». En Edge o Chrome, busca «Instalar» en el menú del navegador, si está disponible.
    </p>}
    <p className="text-xs text-fg-2">La reproducción en Discord requiere conexión y el bot activo.</p>
    {update && <div className="space-y-2">
      <p>Hay una actualización disponible. Guarda tus cambios antes de recargar.</p>
      <Button onPress={activate}><RefreshCw size={14}/>Actualizar y recargar</Button>
    </div>}
  </section>;
}
