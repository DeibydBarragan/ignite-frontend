"use client";

import { useCallback, useEffect, useState } from "react";
import { markUnsupported, recordDiscovery } from "@/lib/discovery-rollout";
import type { Result } from "@/lib/http";

export const SEARCH_LIMIT = 12;
type Page<T, M> = { results: T[]; nextCursor: string | null; album?: M };
type Loader<T, M> = (query: string, options: {
  signal: AbortSignal;
  cursor?: string;
  limit: number;
}) => Promise<Result<Page<T, M>>>;

interface State<T, M = never> {
  album?: M;
  results: T[];
  firstPageSize: number;
  cursor?: string;
  pending: boolean;
  initial: boolean;
  manual: boolean;
  error?: "expired" | "rate" | "failed";
}

export interface SearchProgress {
  initial: boolean;
  pending: boolean;
  automatic: boolean;
  hasMore: boolean;
  error?: State<unknown>["error"];
  loadMore: () => void;
}

// El contenedor se monta con una clave que incluye servidor, filtro y consulta.
// Cada montaje conserva sus propias tarjetas y cancela todas sus peticiones al salir.
export function usePagedSearch<T, M = never>(query: string, enabled: boolean, load: Loader<T, M>, catalog = false, artists = false) {
  const active = enabled && (catalog || (query.length >= 2 && query.length <= 100));
  const [state, setState] = useState<State<T, M>>({
    results: [], firstPageSize: 0, pending: active, initial: active, manual: false,
  });
  const { pending, initial, cursor, error } = state;
  const refresh = error === "expired";

  useEffect(() => {
    if (!pending || !active) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const timer = window.setTimeout(async () => {
      const after = refresh ? undefined : cursor;
      const start = performance.now();
      const res = await load(query, { cursor: after, limit: SEARCH_LIMIT, signal });
      if (signal.aborted) return;
      recordDiscovery(catalog || artists ? "catalog" : after ? "next" : "initial", res.ok, performance.now() - start);
      if (artists && !res.ok && [404, 405, 501].includes(res.status ?? 0)) markUnsupported();
      setState(previous => {
        if (!res.ok) {
          const problem = refresh || res.status === 410 ? "expired" : res.status === 429 ? "rate" : "failed";
          return { ...previous, initial: false, pending: false, error: problem };
        }
        const { results, nextCursor } = res.data;
        return {
          results: after ? [...previous.results, ...results] : results,
          album: res.data.album,
          firstPageSize: after ? previous.firstPageSize : results.length,
          cursor: nextCursor && nextCursor !== after ? nextCursor : undefined,
          pending: false,
          initial: false,
          manual: results.length < SEARCH_LIMIT,
        };
      });
    }, initial && !catalog ? 350 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, artists, catalog, cursor, initial, load, pending, query, refresh]);

  const loadMore = useCallback(() => {
    setState(previous => previous.pending || (!previous.cursor && !previous.error)
      ? previous : { ...previous, pending: true });
  }, []);

  const progress: SearchProgress = {
    initial, pending, error, loadMore,
    hasMore: !!cursor,
    automatic: !!cursor && !state.manual && !pending && !error,
  };
  return { results: state.results, firstPageSize: state.firstPageSize, progress, album: state.album };
}
