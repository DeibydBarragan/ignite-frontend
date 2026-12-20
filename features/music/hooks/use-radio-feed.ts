import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Song } from "@/types/domain";
import { extendRadio, startRadio, type RadioFeed } from "../lib/radio-feed";
import type { SearchProgress } from "./use-paged-search";

interface State {
  base: RadioFeed;
  feed: RadioFeed;
  pending: boolean;
  error?: SearchProgress["error"];
  manual?: boolean;
}

export function useRadioFeed(initial: Song[], seed: Song | null, active: boolean, excluded?: Song[]) {
  const base = useMemo(() => startRadio(initial, seed, excluded), [initial, seed, excluded]);
  const [state, setState] = useState<State>();
  const controller = useRef<AbortController | null>(null);
  const current = state?.base === base ? state : undefined;
  const feed = current?.feed ?? base;
  const pending = current?.pending ?? false;
  const hasMore = feed.sources.length > 0;

  const loadMore = useCallback(() => {
    if (!active || !hasMore || controller.current) return;
    setState({ base, feed, pending: true });
  }, [active, base, feed, hasMore]);

  useEffect(() => {
    if (!active || !pending) return;
    const request = new AbortController();
    controller.current = request;
    const { signal } = request;
    void extendRadio(feed, seed, signal).then(result => {
      if (!signal.aborted) setState({
        base, feed: result.feed, pending: false, error: result.error,
        manual: result.feed.songs.length === feed.songs.length,
      });
    }).catch(() => {
      if (!signal.aborted) setState({ base, feed, pending: false, error: "failed" });
    }).finally(() => {
      if (controller.current === request) controller.current = null;
    });
    return () => {
      request.abort();
      controller.current = null;
    };
  }, [active, base, pending, feed, seed]);

  const progress: SearchProgress = {
    pending, hasMore, loadMore, initial: false, error: current?.error,
    automatic: active && hasMore && !pending && !current?.error && !current?.manual,
  };
  return { songs: feed.songs, progress };
}
