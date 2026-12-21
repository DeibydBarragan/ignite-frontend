"use client";

import { useState } from "react";
import { Plus, RotateCcw, Lock, Sparkles, X, MessageSquareQuote, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VOICE_COMMAND_ICONS } from "./voice-command-icons";
import type { VoiceCommandDefinition } from "../types/voice-types";
import type { VoiceBindingsCardProps } from "./voice-bindings-card";

interface DetailProps extends VoiceBindingsCardProps {
  selected: VoiceCommandDefinition;
  selectedCustom: string[];
}

export function VoiceCommandDetail({
  bindings, onBindingsChange, selected, selectedCustom, wakeWord, templates,
  onTemplatesChange, ttsEnabled, onSave, isSaving, isDirty,
}: DetailProps) {
  const [customInput, setCustomInput] = useState("");
  const handleAddPhrase = () => {
    const raw = customInput.trim().toLowerCase();
    if (!raw) return;
    if (bindings.some((b) => b.phrase.toLowerCase() === raw)) {
      setCustomInput("");
      return;
    }
    onBindingsChange([{ phrase: raw, command_id: selected.id }, ...bindings]);
    setCustomInput("");
  };

  const handleRemovePhrase = (phrase: string) => {
    onBindingsChange(bindings.filter((b) => b.phrase.toLowerCase() !== phrase.toLowerCase()));
  };

  const currentTemplate = templates[selected.id] ?? selected.defaultTemplate;
  const templateIsCustom = currentTemplate !== selected.defaultTemplate;

  const handleTemplateChange = (value: string) => {
    onTemplatesChange({ ...templates, [selected.id]: value });
  };
  const handleResetTemplate = () => {
    onTemplatesChange({ ...templates, [selected.id]: selected.defaultTemplate });
  };

  return (
    <div className="min-w-0 rounded-xl bg-raised p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-md bg-card text-fg-2 shrink-0">{VOICE_COMMAND_ICONS[selected.id]}</div>
          <div>
            <h4 className="font-medium text-sm text-fg">{selected.label}</h4>
            <span className="block font-mono text-xs text-fg-3">ID: /{selected.id}</span>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md border border-line font-mono text-xs text-fg-3 shrink-0">
          {selected.requiresParam ? "+ parámetro" : "sin parámetro"}
        </span>
      </div>

      <p className="text-sm text-fg-2">{selected.description}</p>

      {/* Default phrases */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2 mb-1.5">
          <Lock size={13} strokeWidth={1.5} className="text-fg-3" />
          <span>Frases de fábrica:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {selected.defaultPhrases.map((phrase) => (
            <span key={phrase} className="px-2 py-1 rounded-md border border-line font-mono text-xs text-fg">
              &ldquo;{phrase}&rdquo;
            </span>
          ))}
        </div>
      </div>

      {/* Custom phrases */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2 mb-1.5">
          <Sparkles size={13} strokeWidth={1.5} className="text-fg-3" />
          <span>Tus frases ({selectedCustom.length}):</span>
        </div>
        {selectedCustom.length === 0 ? (
          <p className="text-xs text-fg-3">Aún no añades frases propias.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedCustom.map((phrase) => (
              <span key={phrase} className="inline-flex max-w-full items-center gap-1 px-2 py-1 rounded-md border border-line font-mono text-xs text-fg">
                <span className="min-w-0 wrap-anywhere">&ldquo;{phrase}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => handleRemovePhrase(phrase)}
                  className="ui-tool grid size-7 shrink-0 place-items-center text-fg-3 hover:text-danger transition-colors cursor-pointer"
                  title={`Eliminar frase "${phrase}"`}
                >
                  <X size={12} strokeWidth={1.5} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); handleAddPhrase(); }}>
        <label className="min-w-36 flex-1 text-xs font-medium text-fg-2">
          Nueva frase
          <input type="text" placeholder={`Añadir frase para /${selected.id}...`} value={customInput}
            onChange={e => setCustomInput(e.target.value)}
            className="ui-target glass-input mt-1.5 h-10 w-full px-3 text-base text-fg sm:text-sm" />
        </label>
        <Button type="submit" variant="solid" size="md" className="ui-target" isDisabled={!customInput.trim()}>
          <Plus size={15} /> Añadir
        </Button>
      </form>

      {/* Example */}
      <div className="text-xs text-fg-3 flex items-center gap-1.5 flex-wrap">
        <span className="font-medium text-fg-2">Ejemplo:</span>
        <span className="min-w-0 wrap-anywhere font-mono text-fg-2">
          &ldquo;{wakeWord || "bot"} {selected.defaultPhrases[0]}{" "}
          {selected.paramPlaceholder ? selected.paramPlaceholder.split(",")[0].replace("ej. ", "") : ""}&rdquo;
        </span>
      </div>

      {/* Spoken reply template for THIS command */}
      <div className="pt-3 border-t border-line space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2">
            <MessageSquareQuote size={14} strokeWidth={1.5} className="text-fg-3" />
            <span>Respuesta hablada</span>
            {!ttsEnabled && <span className="font-normal text-fg-3">(confirmación desactivada)</span>}
          </div>
          {templateIsCustom && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleResetTemplate}
              title="Restaurar respuesta predeterminada"
              className="ui-tool shrink-0 text-fg-3 hover:text-fg"
            >
              <RotateCcw size={12} strokeWidth={1.5} />
            </Button>
          )}
        </div>
        <input
          type="text"
          aria-label="Respuesta hablada" value={currentTemplate}
          onChange={(e) => handleTemplateChange(e.target.value)}
          placeholder={selected.defaultTemplate}
          disabled={!ttsEnabled}
          className="ui-target glass-input h-10 w-full px-3 text-base sm:text-sm placeholder:text-fg-3 disabled:opacity-50"
        />
        <p className="text-xs text-fg-3">
          {selected.defaultTemplate === "{answer}"
            ? 'Usa {answer} para incluir la respuesta. Por defecto: "{answer}"'
            : selected.requiresParam
              ? `Usa {query} para incluir lo que dijiste. Por defecto: "${selected.defaultTemplate}"`
              : `Por defecto: "${selected.defaultTemplate}"`}
        </p>
      </div>

      {/* In-form save: appears while there are unsaved changes (phrases or reply) */}
      {isDirty && (
        <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
          <span className="text-xs text-warning">Cambios sin guardar</span>
          <Button variant="solid" size="sm" onClick={onSave} isLoading={isSaving} isDisabled={isSaving} className="ui-target px-4">
            <Save size={14} strokeWidth={1.5} />
            <span>Guardar</span>
          </Button>
        </div>
      )}
    </div>
  );
}
