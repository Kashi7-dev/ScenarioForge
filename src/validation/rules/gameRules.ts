import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES } from "../constants";

import { isBlank, findDuplicateIds } from "../validationUtils";

export function validateGameRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const context = {
    gameId: game.id,
    category: "game" as const,
  };

  // ========================================
  // GAME ID
  // ========================================

  if (isBlank(game.id)) {
    issues.push({
      ...context,
      code: CODES.EMPTY_GAME_ID,
      severity: "error",
      message: "Game ID is required.",
    });
  }

  // ========================================
  // GAME TITLE
  // ========================================

  if (isBlank(game.title)) {
    issues.push({
      ...context,
      code: CODES.EMPTY_GAME_TITLE,
      severity: "error",
      message: "Game title is required.",
      suggestion: "Enter a game title.",
    });
  }

  // ========================================
  // GAME DESCRIPTION
  // ========================================

  if (isBlank(game.description)) {
    issues.push({
      ...context,
      code: CODES.EMPTY_GAME_DESCRIPTION,
      severity: "warning",
      message: "Game description is empty.",
      suggestion: "Add a description explaining the game.",
    });
  }

  // ========================================
  // SCENE COUNT
  // ========================================

  if (game.scenes.length === 0) {
    issues.push({
      ...context,
      code: CODES.NO_SCENES,
      severity: "error",
      message: "The game has no scenes.",
      suggestion: "Create at least one scene.",
    });
  }

  // ========================================
  // ENDING COUNT
  // ========================================

  if (game.endings.length === 0) {
    issues.push({
      ...context,
      code: CODES.NO_ENDINGS,
      severity: "error",
      message: "The game has no endings.",
      suggestion: "Create at least one ending.",
    });
  }

  // ========================================
  // START SCENE
  // ========================================

  if (isBlank(game.startSceneId)) {
    issues.push({
      ...context,
      code: CODES.MISSING_START_SCENE,
      severity: "error",
      message: "The game has no start scene.",
      suggestion: "Select a scene as the start scene.",
    });
  } else if (!game.scenes.some((scene) => scene.id === game.startSceneId)) {
    issues.push({
      ...context,
      code: CODES.INVALID_START_SCENE,
      severity: "error",
      message: "The configured start scene does not exist.",
      suggestion: "Select an existing scene.",
    });
  }

  // ========================================
  // DUPLICATE NODE IDS
  // ========================================

  const nodeIds = [
    ...game.scenes.map((scene) => scene.id),

    ...game.endings.map((ending) => ending.id),
  ];

  const duplicates = findDuplicateIds(nodeIds);

  for (const id of duplicates) {
    issues.push({
      ...context,
      code: CODES.DUPLICATE_NODE_ID,
      severity: "error",
      message: `Duplicate node ID: "${id}".`,
      suggestion: "Ensure every scene and ending has a unique ID.",
    });
  }

  return issues;
}
