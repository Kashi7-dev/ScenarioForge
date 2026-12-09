import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES, VALIDATION_CONFIG } from "../constants";

import { isBlank } from "../validationUtils";

export function validateEndingRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const allowedRanks = new Set<string>(VALIDATION_CONFIG.ALLOWED_ENDING_RANKS);

  for (const ending of game.endings) {
    const context = {
      gameId: game.id,
      endingId: ending.id,
      category: "ending" as const,
    };

    // ENDING ID

    if (isBlank(ending.id)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_ENDING_ID,
        severity: "error",
        message: "Ending ID is required.",
      });
    }

    // ENDING TITLE

    if (isBlank(ending.title)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_ENDING_TITLE,
        severity: "error",
        message: "Ending title is required.",
        suggestion: "Enter an ending title.",
      });
    }

    // ENDING DESCRIPTION

    if (isBlank(ending.description)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_ENDING_DESCRIPTION,
        severity: "warning",
        message: `Ending "${ending.title}" has no description.`,
        suggestion: "Describe the outcome of the game.",
      });
    }

    // ENDING LESSON

    if (isBlank(ending.lesson)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_ENDING_LESSON,
        severity: "warning",
        message: `Ending "${ending.title}" has no lesson.`,
        suggestion: "Explain what the player can learn from this outcome.",
      });
    }

    // ENDING RANK

    if (!allowedRanks.has(ending.rank)) {
      issues.push({
        ...context,
        code: CODES.INVALID_ENDING_RANK,
        severity: "error",
        message: `Ending "${ending.title}" has invalid rank "${ending.rank}".`,
        suggestion: "Use rank S, A, B, C, or D.",
      });
    }

    // ENDING MEDIA

    if (!ending.media) {
      issues.push({
        ...context,
        code: CODES.ENDING_WITHOUT_MEDIA,
        severity: "warning",
        message: `Ending "${ending.title}" has no media.`,
        suggestion: "Assign an image or video if appropriate.",
      });
    }
  }

  return issues;
}
