import { useEffect, useState } from "react";

const STORAGE_KEY = "scenarioforge.keyboard.enabled";

export function useKeyboardPreference() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "false";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Storage may be unavailable.
    }
  }, [enabled]);

  return {
    enabled,
    setEnabled,
  };
}
