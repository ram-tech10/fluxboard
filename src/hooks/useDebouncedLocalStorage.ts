import { useEffect, useRef } from "react";

const STORAGE_KEY = "fluxboard";

export function useDebouncedLocalStorage<TState>(
  state: TState,
  delay = 800
): void {
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }

    timer.current = window.setTimeout(() => {
      try {
        const serialized = JSON.stringify(state);
        window.localStorage.setItem(STORAGE_KEY, serialized);
      } catch {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore secondary failures
        }
      }
    }, delay);

    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    };
  }, [state, delay]);
}

export function safelyHydrateFromLocalStorage<TExpected>(
  validate: (parsed: unknown) => TExpected | null
): TExpected | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    return validate(parsed);
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}
