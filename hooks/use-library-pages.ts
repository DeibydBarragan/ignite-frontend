"use client";

import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import { mergeRows, PAGE_SIZE, type Page } from "@/lib/library-pages";

type Read<T> = (offset: number, signal: AbortSignal) => Promise<Page<T>>;

export function useLibraryPages<T extends { id: string }>(key: string, read: Read<T>) {
  const [data, setData] = useState({
    key: "", items: [] as T[], total: 0, offset: 0, more: true, pending: false, error: false,
  });
  const active = useRef<AbortController | null>(null);
  const load = useCallback(async (offset: number, keep = 0) => {
    if (!key || (active.current && offset)) return;
    active.current?.abort();
    const request = new AbortController();
    active.current = request;
    setData(prev => ({ ...prev, pending: true, error: false }));
    try {
      const { rows, total } = await read(offset, request.signal);
      // Tras editar, restaurar las páginas abiertas sin perder la posición de desplazamiento.
      while (!offset && rows.length < keep && total !== null && rows.length < total) {
        const extra = await read(rows.length, request.signal);
        if (!extra.rows.length) break;
        rows.push(...extra.rows);
      }
      if (request.signal.aborted) return;
      setData(prev => {
        const items = mergeRows(offset ? prev.items : [], rows);
        const end = offset + rows.length;
        const more = !!rows.length && (total === null ? rows.length >= PAGE_SIZE : end < total);
        return { key, items, total: total ?? items.length, offset: end, more, pending: false, error: false };
      });
    } catch {
      if (!request.signal.aborted) setData(prev => ({
        ...prev, key, error: true, pending: false,
        ...(prev.key === key ? {} : { items: [], total: 0, offset: 0, more: true }),
      }));
    } finally {
      if (active.current === request) active.current = null;
    }
  }, [read, key]);

  useEffect(() => {
    let disposed = false;
    queueMicrotask(() => { if (!disposed) void load(0); });
    return () => {
      disposed = true;
      active.current?.abort();
      active.current = null;
    };
  }, [load]);

  const update = useCallback((action: SetStateAction<T[]>) => {
    setData(prev => {
      if (prev.key !== key) return prev;
      const items = typeof action === "function" ? action(prev.items) : action;
      const delta = items.length - prev.items.length;
      return { ...prev, items, total: prev.total + delta, offset: prev.offset + delta };
    });
  }, [key]);
  const next = useCallback(() => load(data.key === key ? data.offset : 0), [data.offset, data.key, key, load]);
  const reload = useCallback(() => load(0, data.offset), [load, data.offset]);
  const valid = !!key && data.key === key;
  return {
    items: valid ? data.items : [], update, reload,
    page: {
      total: valid ? data.total : 0, more: valid && data.more, error: valid && data.error,
      pending: !!key && (!valid || data.pending), next,
    },
  };
}

export type LibraryPage = ReturnType<typeof useLibraryPages>["page"];

export function useCompleteLibrary(enabled: boolean, page: LibraryPage) {
  const { pending, error, more, next } = page;
  useEffect(() => {
    if (enabled && more && !pending && !error) void next();
  }, [enabled, more, pending, error, next]);
}
