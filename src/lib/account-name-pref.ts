import { useCallback, useEffect, useState } from "react";

export const FULL_NAMES_STORAGE_KEY = "ledgerly:ui:full-account-names:v1";
const FULL_NAMES_EVENT = "ledgerly:full-account-names-change";

export function readShowFullAccountNames(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(FULL_NAMES_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeShowFullAccountNames(next: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FULL_NAMES_STORAGE_KEY, next ? "true" : "false");
  } catch {
    // Ignore storage write errors in restricted environments.
  }
  window.dispatchEvent(new CustomEvent<boolean>(FULL_NAMES_EVENT, { detail: next }));
}

export function useShowFullAccountNames(): [boolean, (next: boolean) => void] {
  const [showFull, setShowFull] = useState<boolean>(() => readShowFullAccountNames());

  useEffect(() => {
    setShowFull(readShowFullAccountNames());
    const onCustom = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setShowFull(typeof custom.detail === "boolean" ? custom.detail : readShowFullAccountNames());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === FULL_NAMES_STORAGE_KEY || e.key === null) {
        setShowFull(readShowFullAccountNames());
      }
    };
    window.addEventListener(FULL_NAMES_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(FULL_NAMES_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    setShowFull(next);
    writeShowFullAccountNames(next);
  }, []);

  return [showFull, update];
}
