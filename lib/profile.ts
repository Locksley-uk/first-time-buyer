"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PROFILE, type Profile } from "./types";

export type { Profile } from "./types";
export { DEFAULT_PROFILE } from "./types";

/** Small localStorage-backed state hook. Data never leaves the browser except
 * when the user sends a question to the AI helper with "share my plan" on. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue({ ...initial, ...JSON.parse(raw) });
    } catch {
      /* storage unavailable: keep defaults */
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  }, [key, value, loaded]);

  return [value, setValue, loaded] as const;
}

export function useProfile() {
  return useStored<Profile>("ftb.profile", DEFAULT_PROFILE);
}
