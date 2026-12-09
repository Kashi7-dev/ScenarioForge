import { useEffect, useRef } from "react";

export function useSceneFocus(enabled: boolean, sceneId: string) {
  const focusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;

    const frameId = requestAnimationFrame(() => {
      const element = focusRef.current;

      if (!element) return;

      element.focus({
        preventScroll: true,
      });
    });

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [enabled, sceneId]);

  return focusRef;
}
