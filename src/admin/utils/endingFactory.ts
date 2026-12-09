import type { GameEnding } from "../../types/game";

import type { EndingFormData } from "../types/admin";

export function createNewEnding(data: EndingFormData): GameEnding {
  return {
    id: `ending-${crypto.randomUUID()}`,

    title: data.title.trim(),

    description: data.description.trim(),

    rank: data.rank,

    lesson: data.lesson.trim(),
  };
}

export function cloneEnding(ending: GameEnding): GameEnding {
  return {
    ...structuredClone(ending),

    id: `ending-${crypto.randomUUID()}`,

    title: `${ending.title.slice(0, 93)} (Copy)`,
  };
}
