"use client";

import { useState } from "react";
import {
  Radio,
  Sparkles,
  Lock,
  Plus,
  X,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface VoiceWakeCardProps {
  wakeWord: string;
  onWakeWordChange: (value: string) => void;
}

const DEFAULT_WAKE_WORDS = ["bot", "ignite"];

export function VoiceWakeCard({
  wakeWord,
  onWakeWordChange,
}: VoiceWakeCardProps) {
  const [newWakeInput, setNewWakeInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  // Parse all configured wake words
  const rawWords = (wakeWord || "")
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  // Custom words: any configured word that is not in the built-in defaults
  const customWakeWords = rawWords.filter(
    (w) => !DEFAULT_WAKE_WORDS.includes(w)
  );

  const handleAddWakeWord = () => {
    const cleaned = newWakeInput.trim().toLowerCase();
    setInputError(null);

    if (!cleaned) return;

    if (cleaned.length < 2) {
      setInputError("La palabra debe tener al menos 2 caracteres.");
      return;
    }

    if (DEFAULT_WAKE_WORDS.includes(cleaned)) {
      setInputError(`"${cleaned}" ya es una palabra de activación predeterminada.`);
      return;
    }

    if (customWakeWords.includes(cleaned)) {
      setInputError(`"${cleaned}" ya está en tu lista de palabras de activación.`);
      return;
    }

    const updatedCustom = [...customWakeWords, cleaned];
    onWakeWordChange([...DEFAULT_WAKE_WORDS, ...updatedCustom].join(", "));
    setNewWakeInput("");
  };

  const handleRemoveWakeWord = (wordToRemove: string) => {
    const updatedCustom = customWakeWords.filter((w) => w !== wordToRemove);
    onWakeWordChange([...DEFAULT_WAKE_WORDS, ...updatedCustom].join(", "));
  };

  return (
    <div className="glass-card space-y-6 p-5 sm:p-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-raised text-fg-2">
          <Radio size={18} strokeWidth={1.5} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-medium text-fg">
              Activación por voz
            </h3>
            <span className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-xs text-fg-2">
              <Sparkles size={12} strokeWidth={1.5} /> Groq Whisper
            </span>
          </div>
          <p className="text-sm text-fg-2">
            Configura las palabras con las que despiertas al bot antes de darle una orden.
          </p>
        </div>
      </div>

      {/* Wake words: flat rows, neutral chips */}
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-sm font-medium text-fg">
            <span>Palabras de activación (wake words)</span>
            <span
              title="Cualquiera de estas palabras despertará al bot en el canal antes de ejecutar lo que digas."
              className="cursor-help text-fg-3 hover:text-fg-2"
            >
              <HelpCircle size={14} strokeWidth={1.5} />
            </span>
          </div>
          <p className="text-sm text-fg-2">
            El bot procesará y ejecutará tu comando cuando tu frase empiece por alguna de estas palabras.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-fg-3">
            Palabras activas ({DEFAULT_WAKE_WORDS.length + customWakeWords.length})
          </div>

          <ul className="divide-y divide-line">
            {[...DEFAULT_WAKE_WORDS, ...customWakeWords].map((word) => {
              const isDefault = DEFAULT_WAKE_WORDS.includes(word);
              return (
                <li key={word} className="flex items-center justify-between gap-3 py-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-fg">
                    {isDefault && <Lock size={12} strokeWidth={1.5} className="text-fg-3" />}
                    <span>&ldquo;{word}&rdquo;</span>
                  </span>
                  {isDefault ? (
                    <span
                      className="text-xs text-fg-3"
                      title="Palabra de activación predeterminada del sistema (siempre activa)"
                    >
                      Predeterminado
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRemoveWakeWord(word)}
                      title={`Eliminar "${word}"`}
                      className="cursor-pointer rounded-md p-1 text-fg-3 transition-colors hover:bg-raised hover:text-fg"
                    >
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Quick Add Custom Wake Word Input */}
          <div className="pt-2">
            <div className="flex max-w-md items-center gap-2">
              <input
                type="text"
                value={newWakeInput}
                onChange={(e) => {
                  setNewWakeInput(e.target.value);
                  if (inputError) setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddWakeWord();
                  }
                }}
                placeholder="Añadir palabra personalizada (ej. jarvis, oye, asistente)"
                className="glass-input flex-1 px-3 py-2 text-xs font-medium text-fg placeholder:text-fg-3"
              />
              <Button
                variant="glass"
                size="sm"
                onClick={handleAddWakeWord}
                disabled={!newWakeInput.trim()}
                className="shrink-0 px-3"
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>Añadir</span>
              </Button>
            </div>
            {inputError && (
              <p className="mt-1 text-xs font-medium text-danger">
                {inputError}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
