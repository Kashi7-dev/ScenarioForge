import type {
  RuntimeStateInput,
  RuntimeDebugSnapshot,
  DebugEvent,
  DebugEventType,
} from "./types";

export const MAX_DEBUG_EVENTS = 200;

// ==========================================
// SNAPSHOT
// ==========================================

export function createRuntimeDebugSnapshot(
  state: RuntimeStateInput,
): RuntimeDebugSnapshot {
  return {
    currentNodeId: state.currentNodeId,

    stats: structuredClone(state.stats),

    history: structuredClone([...state.history]),

    isFinished: state.isFinished,

    capturedAt: new Date().toISOString(),
  };
}

// ==========================================
// EVENT FACTORY
// ==========================================

export function createDebugEvent(
  type: DebugEventType,
  message: string,
): DebugEvent {
  return {
    id: crypto.randomUUID(),

    type,

    message,

    timestamp: new Date().toISOString(),
  };
}

// ==========================================
// STATE COMPARISON
// ==========================================

export function hasRuntimeChanged(
  previous: RuntimeDebugSnapshot,
  next: RuntimeDebugSnapshot,
): boolean {
  return (
    previous.currentNodeId !== next.currentNodeId ||
    previous.isFinished !== next.isFinished ||
    JSON.stringify(previous.stats) !== JSON.stringify(next.stats) ||
    JSON.stringify(previous.history) !== JSON.stringify(next.history)
  );
}

// ==========================================
// GENERATE EVENTS
// ==========================================

export function generateDebugEvents(
  previous: RuntimeDebugSnapshot | null,
  next: RuntimeDebugSnapshot,
): DebugEvent[] {
  if (!previous) {
    return [
      createDebugEvent("init", "Runtime initialized."),

      createDebugEvent("node", `Entered node: ${next.currentNodeId}`),

      ...(next.isFinished
        ? [createDebugEvent("finish", `Game finished at ${next.currentNodeId}`)]
        : []),
    ];
  }

  const events: DebugEvent[] = [];

  // Choice history changes

  const historyDifference = next.history.length - previous.history.length;

  if (historyDifference > 0) {
    events.push(
      createDebugEvent(
        "choice",
        `${historyDifference} choice(s) recorded. ` +
          `Total: ${next.history.length}`,
      ),
    );
  }

  // Stat changes

  const statIds = new Set([
    ...Object.keys(previous.stats),
    ...Object.keys(next.stats),
  ]);

  for (const statId of statIds) {
    const oldValue = previous.stats[statId];
    const newValue = next.stats[statId];

    if (oldValue === newValue) {
      continue;
    }

    if (typeof oldValue === "number" && typeof newValue === "number") {
      const difference = newValue - oldValue;

      const formattedDifference =
        difference > 0 ? `+${difference}` : String(difference);

      events.push(
        createDebugEvent(
          "stat",
          `${statId}: ${oldValue} → ${newValue} ` + `(${formattedDifference})`,
        ),
      );
    } else {
      events.push(
        createDebugEvent(
          "stat",
          `${statId}: ${String(oldValue)} → ${String(newValue)}`,
        ),
      );
    }
  }

  // Node changes

  if (previous.currentNodeId !== next.currentNodeId) {
    events.push(
      createDebugEvent(
        "node",
        `${previous.currentNodeId} → ${next.currentNodeId}`,
      ),
    );
  }

  // Ending detection

  if (!previous.isFinished && next.isFinished) {
    events.push(
      createDebugEvent("finish", `Game finished at ${next.currentNodeId}`),
    );
  }

  if (events.length === 0 && hasRuntimeChanged(previous, next)) {
    events.push(createDebugEvent("state", "Runtime state updated."));
  }

  return events;
}
