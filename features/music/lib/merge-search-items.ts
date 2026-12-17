// La primera tanda prioriza la biblioteca. Las coincidencias descubiertas
// más tarde se añaden en su posición para no mover tarjetas ya visibles.
export function mergeSearchItems<T extends { id: string; url: string }>(
  library: T[],
  remote: T[],
  matches: (item: T) => boolean,
  urlKey: (url: string) => string,
  firstPageSize = remote.length,
) {
  const byId = new Map<string, T>();
  const byUrl = new Map<string, T>();
  const ids = new Set<string>();
  const urls = new Set<string>();
  const saved: T[] = [];
  const publicItems: T[] = [];
  const leading: T[] = [];
  const rest: T[] = [];

  function seen(item: T, key: string) {
    return ids.has(item.id) || (!!key && urls.has(key));
  }

  function mark(item: T, key: string) {
    ids.add(item.id);
    if (key) urls.add(key);
  }

  for (const item of library) {
    const key = urlKey(item.url);
    byId.set(item.id, item);
    if (key) byUrl.set(key, item);
    if (matches(item) && !seen(item, key)) {
      mark(item, key);
      saved.push(item);
      leading.push(item);
    }
  }

  remote.forEach((item, index) => {
    const key = urlKey(item.url);
    const local = byId.get(item.id) ?? byUrl.get(key);
    if (seen(item, key)) return;
    if (local) {
      const localKey = urlKey(local.url);
      if (seen(local, localKey)) return;
      mark(local, localKey);
      saved.push(local);
    } else {
      publicItems.push(item);
    }
    mark(item, key);
    if (local && index < firstPageSize) leading.push(local);
    else rest.push(local ?? item);
  });
  return { saved, publicItems, combined: [...leading, ...rest] };
}
