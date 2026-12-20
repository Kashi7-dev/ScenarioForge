import type { ChoiceCondition, GameChoice, GameStats } from "../types/game";

// ==========================================
// EVALUATE SINGLE CONDITION
// ==========================================

export function evaluateCondition(
  condition: ChoiceCondition,
  stats: GameStats,
): boolean {
  const currentValue = stats[condition.statId];

  if (!Number.isFinite(currentValue) || !Number.isFinite(condition.value)) {
    return false;
  }

  switch (condition.operator) {
    case ">=":
      return currentValue >= condition.value;

    case "<=":
      return currentValue <= condition.value;

    case ">":
      return currentValue > condition.value;

    case "<":
      return currentValue < condition.value;

    case "==":
      return currentValue === condition.value;

    case "!=":
      return currentValue !== condition.value;

    default:
      return false;
  }
}

// ==========================================
// EVALUATE CHOICE
// ==========================================

export function isChoiceAvailable(
  choice: GameChoice,
  stats: GameStats,
): boolean {
  const conditions = choice.conditions;

  if (!conditions || conditions.length === 0) {
    return true;
  }

  return conditions.every((condition) => evaluateCondition(condition, stats));
}

// ==========================================
// FILTER AVAILABLE CHOICES
// ==========================================

export function getAvailableChoices(
  choices: GameChoice[],
  stats: GameStats,
): GameChoice[] {
  return choices.filter((choice) => isChoiceAvailable(choice, stats));
}
