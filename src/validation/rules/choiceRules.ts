import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES } from "../constants";

import { isBlank, findDuplicateIds } from "../validationUtils";

export function validateChoiceRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // Create lookup sets.

  const nodeIds = new Set([
    ...game.scenes.map((scene) => scene.id),

    ...game.endings.map((ending) => ending.id),
  ]);

  const statIds = new Set(game.stats.map((stat) => stat.id));

  for (const scene of game.scenes) {
    // ======================================
    // DUPLICATE CHOICE IDS
    // ======================================

    const duplicateIds = findDuplicateIds(
      scene.choices.map((choice) => choice.id),
    );

    for (const id of duplicateIds) {
      issues.push({
        gameId: game.id,
        sceneId: scene.id,
        choiceId: id,
        category: "choice",
        severity: "error",
        code: CODES.DUPLICATE_CHOICE_ID,
        message: `Duplicate choice ID "${id}" in scene "${scene.title}".`,
        suggestion: "Use unique choice IDs within each scene.",
      });
    }

    // ======================================
    // VALIDATE INDIVIDUAL CHOICES
    // ======================================

    for (const choice of scene.choices) {
      const context = {
        gameId: game.id,
        sceneId: scene.id,
        choiceId: choice.id,
        category: "choice" as const,
      };

      // CHOICE ID

      if (isBlank(choice.id)) {
        issues.push({
          ...context,
          code: CODES.EMPTY_CHOICE_ID,
          severity: "error",
          message: "Choice ID is required.",
        });
      }

      // CHOICE TEXT

      if (isBlank(choice.text)) {
        issues.push({
          ...context,
          code: CODES.EMPTY_CHOICE_TEXT,
          severity: "error",
          message: "Choice text is required.",
          suggestion: "Enter the text displayed to players.",
        });
      }

      // CHOICE DESTINATION

      if (isBlank(choice.nextSceneId)) {
        issues.push({
          ...context,
          code: CODES.MISSING_CHOICE_TARGET,
          severity: "error",
          message: `Choice "${choice.text}" has no destination.`,
          suggestion: "Select a destination scene or ending.",
        });
      } else if (!nodeIds.has(choice.nextSceneId)) {
        issues.push({
          ...context,
          code: CODES.INVALID_CHOICE_TARGET,
          severity: "error",
          message: `Choice "${choice.text}" points to a missing node: "${choice.nextSceneId}".`,
          suggestion: "Select an existing destination.",
        });
      } else if (choice.nextSceneId === scene.id) {
        issues.push({
          ...context,
          code: CODES.SELF_LOOP_CHOICE,
          severity: "warning",
          message: `Choice "${choice.text}" returns to its own scene.`,
          suggestion: "Ensure this loop is intentional and has an exit.",
        });
      }

      // ====================================
      // STAT EFFECTS
      // ====================================

      for (const [statId, value] of Object.entries(choice.effects)) {
        if (!statIds.has(statId)) {
          issues.push({
            ...context,
            statId,
            code: CODES.UNKNOWN_STAT_EFFECT,
            severity: "error",
            message: `Choice "${choice.text}" references unknown stat "${statId}".`,
            suggestion: "Remove the effect or create the required stat.",
          });
        }

        if (!Number.isFinite(value)) {
          issues.push({
            ...context,
            statId,
            code: CODES.INVALID_STAT_EFFECT,
            severity: "error",
            message: `Choice "${choice.text}" contains an invalid stat effect.`,
            suggestion: "Use a finite numeric effect value.",
          });
        }
      }
    }
  }

  return issues;
}
