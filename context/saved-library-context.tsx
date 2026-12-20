"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuthCore } from "@/context/auth-context";
import { applyTheme } from "@/components/theme-toggle";
import { useToast } from "@/components/ui/toast";
import { supabase } from "@/lib/supabase/client";
import { STORAGE_KEYS as keys } from "@/lib/storage-keys";
import { PAGE_SIZE, readAll } from "@/lib/library-pages";
import { preferences, savedSchema, savedKey, tables, type Bookmark, type Preferences, type Saved } from "@/lib/saved-library";

function localPrefs(uid: string): Preferences {
  try {
    const raw = localStorage.getItem(keys.savedLibrary + uid);
    return preferences.parse(raw ? JSON.parse(raw) : {
      view: JSON.parse(localStorage.getItem(keys.libraryView) ?? '"grid"'),
      compact: JSON.parse(localStorage.getItem(keys.libraryCompact) ?? 'false'),
      order: JSON.parse(localStorage.getItem(keys.libraryOrder) ?? '"recent"'),
      theme: localStorage.getItem(keys.theme) ?? undefined,
    });
  } catch {
    return { view: "grid", compact: false, order: "recent" };
  }
}

async function readSaved(kind: Saved["kind"], signal: AbortSignal) {
  const rows = await readAll<{item_key: string; payload: unknown}>(async offset => {
    const { data, error, count } = await supabase.from(tables[kind]).select("item_key,payload", {count: "exact"})
      .order("created_at", { ascending: false }).order("item_key")
      .range(offset, offset + PAGE_SIZE - 1).abortSignal(signal);
    if (error) throw error;
    return { rows: data, total: count };
  });
  return rows.flatMap(row => {
    const result = savedSchema.safeParse(row.payload);
    return result.success && result.data.kind === kind && row.item_key === savedKey(result.data) ? [result.data] : [];
  });
}

function useCollection(uid: string) {
  const { toast } = useToast();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [prefs, update] = useState(() => localPrefs(uid));
  useEffect(() => {
    const root = document.documentElement.dataset;
    root.accent = prefs.accent ?? "green";
    root.motion = prefs.animations === false ? "off" : "on";
    root.compact = String(prefs.compact);
  }, [prefs.accent, prefs.animations, prefs.compact]);
  const latest = useRef(prefs);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [revision, refresh] = useState(0);
  const pending = useRef(Promise.resolve());
  const version = useRef(0);
  const retry = useCallback(() => refresh(n => n + 1), []);

  const remember = useCallback((value: Preferences) => {
    latest.current = value;
    update(value);
    try { localStorage.setItem(keys.savedLibrary + uid, JSON.stringify(value)); } catch { /* Sin almacenamiento local. */ }
    if (value.theme) applyTheme(value.theme, false);
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    const { signal } = controller;
    const load = async () => {
      const v = version.current;
      await pending.current;
      if (signal.aborted) return;
      try {
        const groups = await Promise.all((Object.keys(tables) as Saved["kind"][]).map(k => readSaved(k, signal)));
        if (signal.aborted) return;
        if (version.current !== v) { retry(); return; }
        const items = groups.flat();
        setBookmarks(items.filter(item => item.kind !== "preferences"));
        const settings = items.find(item => item.kind === "preferences");
        if (settings) remember(settings.value);
        setError(false);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };
    void load();
    window.addEventListener("focus", retry);
    return () => { controller.abort(); window.removeEventListener("focus", retry); };
  }, [uid, revision, remember, retry]);

  const write = useCallback((item: Saved, remove = false, expected?: string | null) => {
    if (!uid) return Promise.resolve(false);
    ++version.current;
    const key = savedKey(item);
    const job = pending.current.then(async () => {
      if (!mounted.current) return false;
      const table = supabase.from(tables[item.kind]);
      if (expected !== undefined && item.kind === "playlist") {
        const mutation = (remove ? table.delete() : table.update({ payload: item })).eq("item_key", key);
        const column = "payload->value->>revision";
        const filter = expected === null ? mutation.is(column, null) : mutation.eq(column, expected);
        const { data, error } = await filter.select("item_key");
        if (error) throw error;
        if (!data?.length) {
          toast("Esta playlist cambió en otra sesión. Vuelve a abrirla antes de editar.", "error");
          retry();
          return false;
        }
      } else {
        const { error } = remove ? await table.delete().eq("item_key", key)
          : await table.upsert({ item_key: key, payload: item }, { onConflict: "owner_id,item_key" });
        if (error) throw error;
      }
      if (mounted.current && item.kind !== "preferences") setBookmarks(prev => {
        const rest = prev.filter(x => savedKey(x) !== key);
        return remove ? rest : [item, ...rest];
      });
      return true;
    }).catch(() => {
      toast(item.kind === "preferences" ? "No se sincronizaron las preferencias." : "No se pudo actualizar la biblioteca.", "error");
      return false;
    });
    pending.current = job.then(() => {});
    return job;
  }, [toast, uid, retry]);

  const setPrefs = useCallback((patch: Partial<Preferences>) => {
    const value = { ...latest.current, ...patch };
    remember(value);
    void write({ kind: "preferences", value });
  }, [remember, write]);

  useEffect(() => {
    const change = (e: Event) => setPrefs({ theme: (e as CustomEvent<Preferences["theme"]>).detail });
    window.addEventListener("ignite-theme", change);
    return () => window.removeEventListener("ignite-theme", change);
  }, [setPrefs]);

  const index = useMemo(() => new Set(bookmarks.map(savedKey)), [bookmarks]);
  const saved = useCallback((item: Bookmark) => index.has(savedKey(item)), [index]);
  const toggle = useCallback((item: Bookmark) => write(item, saved(item)), [write, saved]);
  return { bookmarks, saved, toggle, write, loading, error, retry, prefs, setPrefs };
}

const Context = createContext<ReturnType<typeof useCollection> | null>(null);
function Account({ uid, children }: { uid: string; children: ReactNode }) {
  const value = useCollection(uid);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function SavedLibraryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthCore();
  const uid = user?.id ?? "";
  return <Account key={uid} uid={uid}>{children}</Account>;
}

export function useSaved() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("Falta SavedLibraryProvider");
  return ctx;
}
