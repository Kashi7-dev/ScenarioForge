import { useEffect } from "react";

type ShortcutHandler = (event: KeyboardEvent) => void;

type ShortcutMap = Record<string, ShortcutHandler>;

interface KeyboardShortcutOptions {
  enabled?: boolean;
  allowRepeat?: boolean;
}

export function useKeyboardShortcuts(
  shortcuts: ShortcutMap,
  options: KeyboardShortcutOptions = {},
): void {
  const { enabled = true, allowRepeat = false } = options;

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      try {
        if (
          localStorage.getItem("scenarioforge.keyboard.enabled") === "false"
        ) {
          return;
        }
      } catch {
        // Continue if storage is unavailable.
      }
      // Ignore events already handled
      if (event.defaultPrevented) return;

      // Ignore keyboard composition
      if (event.isComposing) return;

      // Preserve browser shortcuts
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }

      // Prevent repeated actions
      if (event.repeat && !allowRepeat) {
        return;
      }

      const target = event.target;

      // Do not interfere with form controls
      if (target instanceof HTMLElement) {
        if (
          target.isContentEditable ||
          target.closest(
            "input, textarea, select, " +
              "button, a, [contenteditable], " +
              "[role='textbox'], [role='slider']",
          )
        ) {
          return;
        }
      }

      // Normalize keyboard input
      const key = event.key.toLowerCase();

      const handler = shortcuts[key];

      if (!handler) return;

      // Prevent default browser behavior
      event.preventDefault();

      handler(event);
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [shortcuts, enabled, allowRepeat]);
}
