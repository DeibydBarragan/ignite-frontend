"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { VOICE_COMMANDS, type VoiceBinding } from "../types/voice-types";
import { VOICE_COMMAND_ICONS } from "./voice-command-icons";

interface VoiceCommandsCatalogProps {
  wakeWord: string;
  bindings: VoiceBinding[];
}

export function VoiceCommandsCatalog({ wakeWord, bindings }: VoiceCommandsCatalogProps) {
  const [search, setSearch] = useState("");
  const wakeWords = wakeWord.split(",").map((word) => word.trim()).filter(Boolean);
  const exampleWakeWord = wakeWords[0] || "ignite";
  const query = search.trim().toLocaleLowerCase("es");

  const commands = useMemo(() => VOICE_COMMANDS.map((command) => {
    const phrases = [
      ...command.defaultPhrases,
      ...bindings.filter((binding) => binding.command_id === command.id).map((binding) => binding.phrase),
    ].filter((phrase, index, all) => all.findIndex((candidate) => candidate.toLocaleLowerCase("es") === phrase.toLocaleLowerCase("es")) === index);
    return { ...command, phrases };
  }).filter((command) => !query || [command.label, command.description, ...command.phrases]
    .some((value) => value.toLocaleLowerCase("es").includes(query))), [bindings, query]);

  return (
    <section className="glass-card space-y-5 p-5 sm:p-6" aria-labelledby="voice-catalog-title">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="voice-catalog-title" className="text-base font-semibold text-fg">Comandos disponibles</h2>
          <p className="mt-1 text-sm text-fg-2">Di una palabra de activación seguida de una de las frases de cada comando.</p>
        </div>
        <div className="shrink-0 rounded-lg border border-line bg-raised px-3 py-2">
          <span className="block text-xs text-fg-3">Palabra de activación</span>
          <span className="mt-1 block text-sm font-medium text-fg">{wakeWords.join(" · ") || "ignite"}</span>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar comando o frase"
          aria-label="Buscar comando o frase"
          className="glass-input w-full py-2 pl-9 pr-9 text-sm placeholder:text-fg-3"
        />
        {search && (
          <button type="button" onClick={() => setSearch("")} aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-fg-3 hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
            <X size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {commands.length === 0 ? (
        <p className="rounded-xl border border-line bg-raised px-4 py-8 text-center text-sm text-fg-2">No hay comandos que coincidan con tu búsqueda.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {commands.map((command) => (
            <li key={command.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-raised text-accent">{VOICE_COMMAND_ICONS[command.id]}</span>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-fg">{command.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-fg-2">{command.description}</p>
                </div>
              </div>
              <div className="space-y-2 sm:pl-2">
                <div className="flex flex-wrap gap-1.5">
                  {command.phrases.map((phrase) => (
                    <span key={phrase} className="rounded-md border border-line bg-raised px-2 py-1 text-xs text-fg">{phrase}</span>
                  ))}
                </div>
                <p className="text-xs text-fg-3">
                  <span className="font-medium text-fg-2">Ejemplo: </span>
                  “{exampleWakeWord} {command.phrases[0]}{command.paramPlaceholder ? ` ${command.paramPlaceholder.split(",")[0].replace("ej. ", "")}` : ""}”
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
