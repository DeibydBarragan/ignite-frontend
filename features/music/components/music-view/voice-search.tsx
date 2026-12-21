"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Button } from "@/components/ui/button";

interface Recognition {
  lang: string;
  interimResults: boolean;
  start: () => void;
  abort: () => void;
  onresult: (event: { results: ArrayLike<{isFinal: boolean; 0: { transcript: string }}> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
}

type Recognizer = new () => Recognition;
type Browser = Window & { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer };

export function VoiceSearch({confirm, disabled}: {confirm: (text: string) => void; disabled: boolean}) {
  const [open, show] = useState(false);
  const [listening, listen] = useState(false);
  const [value, edit] = useState("");
  const [notice, inform] = useState("");
  const current = useRef<Recognition | null>(null);
  const timer = useRef<number | undefined>(undefined);
  function abort() {
    window.clearTimeout(timer.current);
    const previous = current.current;
    current.current = null;
    previous?.abort();
  }
  useEffect(() => () => abort(), []);
  function stop() {
    abort();
    listen(false);
  }
  function start() {
    const browser = window as Browser;
    const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Engine) return inform("Este navegador no admite el reconocimiento de voz. Puedes escribir aquí.");
    try {
      const mic = new Engine();
      current.current = mic;
      mic.lang = "es-ES";
      mic.interimResults = true;
      mic.onresult = e => {
        if (current.current !== mic) return;
        const result = e.results[0];
        if (!result) return;
        edit(result[0].transcript.trim().slice(0, 100));
        if (result.isFinal) stop();
      };
      mic.onend = () => {
        if (current.current !== mic) return;
        current.current = null;
        window.clearTimeout(timer.current);
        listen(false);
      };
      mic.onerror = e => {
        if (current.current !== mic) return;
        inform(e.error.includes("not-allowed") ? "No hay permiso para usar el micrófono. Puedes escribir aquí."
          : "No se pudo reconocer la voz. Prueba otra vez o escribe la búsqueda.");
        stop();
      };
      inform("");
      listen(true);
      timer.current = window.setTimeout(stop, 15000);
      mic.start();
    } catch {
      stop();
      inform("No se pudo iniciar el micrófono. Puedes escribir aquí.");
    }
  }
  function close() { stop(); show(false); }
  function submit() {
    if (listening || value.trim().length < 2) return;
    close();
    confirm(value.trim());
  }
  return <>
    <button type="button" aria-label="Buscar por voz" title="Buscar por voz" disabled={disabled}
      className="absolute left-0 grid size-11 place-items-center rounded-full text-fg-2 hover:bg-accent-soft hover:text-accent"
      onClick={() => { edit(""); show(true); start(); }}>
      <Mic size={16} />
    </button>
    {open && <GlassModal isOpen onClose={close} maxWidth="md" title="Buscar por voz"
      subtitle="El navegador procesa tu voz. Revisa el texto antes de buscar."
      footer={<div className="flex flex-wrap justify-end gap-2">
        <Button onPress={close}>Cancelar</Button>
        <Button variant="solid" isDisabled={listening || value.trim().length < 2} onPress={submit}>Buscar</Button>
      </div>}>
      <div className="space-y-3">
        <Button onPress={listening ? stop : start}>
          {listening ? <Square size={14} /> : <Mic size={14} />}{listening ? "Detener" : "Volver a dictar"}
        </Button>
        <p role="status" className="text-sm text-fg-2">{listening ? "Escuchando…" : notice || "Puedes editar la búsqueda."}</p>
        <input className="glass-input h-10 w-full px-3 text-sm" aria-label="Texto de la búsqueda" value={value}
          readOnly={listening} maxLength={100} onChange={e => edit(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); submit(); }
          }} />
      </div>
    </GlassModal>}
  </>;
}
