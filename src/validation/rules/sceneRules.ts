import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES } from "../constants";

import { isBlank } from "../validationUtils";

export function validateSceneRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const scene of game.scenes) {
    const context = {
      gameId: game.id,
      sceneId: scene.id,
      category: "scene" as const,
    };

    // SCENE ID

    if (isBlank(scene.id)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_SCENE_ID,
        severity: "error",
        message: "Scene ID is required.",
      });
    }

    // SCENE TITLE

    if (isBlank(scene.title)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_SCENE_TITLE,
        severity: "error",
        message: "Scene title is required.",
        suggestion: "Enter a descriptive scene title.",
      });
    }

    // SCENE DESCRIPTION

    if (isBlank(scene.description)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_SCENE_DESCRIPTION,
        severity: "warning",
        message: `Scene "${scene.title}" has no description.`,
        suggestion: "Add dialogue or scene information.",
      });
    }

    // CHOICE COUNT

    if (scene.choices.length === 0) {
      issues.push({
        ...context,
        code: CODES.SCENE_WITHOUT_CHOICES,
        severity: "error",
        message: `Scene "${scene.title}" has no choices.`,
        suggestion: "Add a choice leading to another scene or ending.",
      });
    } else if (scene.choices.length === 1) {
      issues.push({
        ...context,
        code: CODES.SINGLE_CHOICE_SCENE,
        severity: "info",
        message: `Scene "${scene.title}" has only one choice.`,
        suggestion: "Consider adding more choices if branching is needed.",
      });
    }

    // MEDIA

    if (!scene.media) {
      issues.push({
        ...context,
        code: CODES.SCENE_WITHOUT_MEDIA,
        severity: "warning",
        message: `Scene "${scene.title}" has no media.`,
        suggestion: "Assign an image or video if appropriate.",
      });
    }
  }

  return issues;
}
