const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ");

export function canCorrect(query: string) {
  return query.length >= 5 && query.length <= 100 && /^[\p{L}\p{M} '\-]+$/u.test(query);
}

// Una sola edición o transposición. Una sugerencia más larga por prefijo suele ser autocompletado.
export function correction(query: string, suggestions: string[]) {
  const original = normalize(query);
  const suggestion = suggestions[0]?.trim();
  if (!canCorrect(query) || !suggestion || !canCorrect(suggestion)) return;
  const candidate = normalize(suggestion);
  if (candidate.startsWith(original) || suggestions.some(text => normalize(text) === original) ||
      original.split(" ").length !== candidate.split(" ").length || Math.abs(original.length - candidate.length) > 1) return;
  let i = 0;
  while (original[i] === candidate[i]) i++;
  const a = original.slice(i);
  const b = candidate.slice(i);
  const match = a.length === b.length ?
    a.slice(1) === b.slice(1) || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2)) :
    a.length > b.length ? a.slice(1) === b : b.slice(1) === a;
  if (match) return suggestion === suggestion.toLowerCase()
    ? suggestion.replace(/(^| )\p{L}/gu, letter => letter.toUpperCase()) : suggestion;
}
