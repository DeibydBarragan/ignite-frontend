"use client";

import { useState } from "react";
import { ArrowRight, BookOpen, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { upsertWord, type Dictionary } from "@/lib/pronunciations";

export function PronunciationDictionary({ entries, onChange }: {
  entries: Dictionary; onChange: (items: Dictionary) => void;
}) {
  const [word, setWord] = useState("");
  const [spoken, setSpoken] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  function clear() { setWord(""); setSpoken(""); setEditing(null); setError(""); }
  return <details className="glass-card p-4 group">
    <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-fg">
      <BookOpen size={16} className="text-accent" /> Diccionario de pronunciación
      <span className="text-xs text-fg-3 tabular-nums">{entries.length}/60</span>
      <span className="ml-auto text-xs text-fg-2 group-open:hidden">Editar</span>
    </summary>
    <p className="text-xs text-fg-2 mb-3 mt-2">Define cómo sonarán tus palabras en la vista previa y en Discord. Se guardan en este navegador para tu cuenta.</p>
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      const next = upsertWord(entries.filter(entry => entry.word !== editing), word, spoken);
      if (!next.success) return setError("Completa ambos campos y guarda un máximo de 60 palabras.");
      onChange(next.data);
      clear();
    }}>
      <label className="text-xs text-fg-2 flex-1 min-w-32">Texto original
        <input required maxLength={48} className="glass-input text-fg w-full mt-1 p-2.5" placeholder="Ignite"
          value={word} onChange={event => setWord(event.target.value)} />
      </label>
      <label className="text-xs text-fg-2 flex-1 min-w-32">Pronunciación
        <input required maxLength={80} className="glass-input text-fg w-full mt-1 p-2.5" placeholder="Ignáit"
          value={spoken} onChange={event => setSpoken(event.target.value)} />
      </label>
      <Button type="submit" variant="solid">{editing ? "Guardar" : "Añadir"}</Button>
      {editing && <Button type="button" variant="ghost" onPress={clear}>Cancelar</Button>}
    </form>
    {error && <p role="alert" className="text-xs text-danger mt-2">{error}</p>}
    <ul className="max-h-64 overflow-y-auto divide-y divide-line mt-3">
      {entries.map(entry => <li key={entry.word} className="flex gap-2 items-center text-sm text-fg py-1.5">
        <span className="flex-1 break-all">{entry.word}</span>
        <ArrowRight size={14} className="text-fg-3" />
        <span className="flex-1 break-all text-fg-2">{entry.spoken}</span>
        <Button size="icon" variant="ghost" aria-label={"Editar " + entry.word} onPress={() => {
          setEditing(entry.word); setWord(entry.word); setSpoken(entry.spoken);
        }}><Pencil size={14} /></Button>
        <Button size="icon" variant="ghost" aria-label={"Eliminar " + entry.word} onPress={() => {
          if (editing === entry.word) clear();
          onChange(entries.filter(item => item !== entry));
        }}><Trash2 size={14} /></Button>
      </li>)}
    </ul>
  </details>;
}
