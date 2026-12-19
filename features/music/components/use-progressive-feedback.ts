import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedbackStatus } from "./song-cover-overlays";

export function useProgressiveFeedback(visibleMs = 1500, fadeMs = 700) {
  const [status, setStatus] = useState<FeedbackStatus>("idle");
  const timersRef = useRef<{ t1?: NodeJS.Timeout; t2?: NodeJS.Timeout }>({});

  const trigger = useCallback(() => {
    if (timersRef.current.t1) clearTimeout(timersRef.current.t1);
    if (timersRef.current.t2) clearTimeout(timersRef.current.t2);

    setStatus("visible");
    timersRef.current.t1 = setTimeout(() => {
      setStatus("fading");
      timersRef.current.t2 = setTimeout(() => {
        setStatus("idle");
      }, fadeMs);
    }, visibleMs);
  }, [visibleMs, fadeMs]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.t1) clearTimeout(timers.t1);
      if (timers.t2) clearTimeout(timers.t2);
    };
  }, []);

  return [status, trigger] as const;
}
