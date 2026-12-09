import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES, VALIDATION_CONFIG } from "../constants";

import { isBlank, findDuplicateIds } from "../validationUtils";

export function validateStatRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const reservedIds = new Set<string>(VALIDATION_CONFIG.RESERVED_STAT_IDS);

  // ========================================
  // COLLECT USED STATS
  // ========================================

  const usedStatIds = new Set<string>();

  for (const scene of game.scenes) {
    for (const choice of scene.choices) {
      for (const [statId, value] of Object.entries(choice.effects)) {
        if (Number.isFinite(value) && value !== 0) {
          usedStatIds.add(statId);
        }
      }
    }
  }

  // ========================================
  // DUPLICATE STAT IDS
  // ========================================

  const duplicates = findDuplicateIds(game.stats.map((stat) => stat.id));

  for (const id of duplicates) {
    issues.push({
      gameId: game.id,
      statId: id,
      category: "stat",
      severity: "error",
      code: CODES.DUPLICATE_STAT_ID,
      message: `Duplicate stat ID "${id}".`,
      suggestion: "Use unique IDs for all stats.",
    });
  }

  // ========================================
  // VALIDATE INDIVIDUAL STATS
  // ========================================

  for (const stat of game.stats) {
    const context = {
      gameId: game.id,
      statId: stat.id,
      category: "stat" as const,
    };

    // STAT ID

    if (isBlank(stat.id)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_STAT_ID,
        severity: "error",
        message: "Stat ID is required.",
      });
    } else if (
      !VALIDATION_CONFIG.STAT_ID_PATTERN.test(stat.id) ||
      reservedIds.has(stat.id.toLowerCase())
    ) {
      issues.push({
        ...context,
        code: CODES.INVALID_STAT_ID,
        severity: "error",
        message: `Invalid stat ID "${stat.id}".`,
        suggestion:
          "Use a lowercase identifier with letters, numbers, or underscores.",
      });
    }

    // STAT NAME

    if (isBlank(stat.name)) {
      issues.push({
        ...context,
        code: CODES.EMPTY_STAT_NAME,
        severity: "error",
        message: "Stat name is required.",
      });
    }

    // STAT RANGE

    const validRange =
      Number.isFinite(stat.min) &&
      Number.isFinite(stat.max) &&
      Number.isFinite(stat.max - stat.min) &&
      stat.min < stat.max;

    if (!validRange) {
      issues.push({
        ...context,
        code: CODES.INVALID_STAT_RANGE,
        severity: "error",
        message: `Stat "${stat.name}" has an invalid range.`,
        suggestion:
          "Ensure minimum and maximum are finite and minimum is less than maximum.",
      });
    }

    // INITIAL VALUE

    const validInitialValue =
      Number.isFinite(stat.initialValue) &&
      (!validRange ||
        (stat.initialValue >= stat.min && stat.initialValue <= stat.max));

    if (!validInitialValue) {
      issues.push({
        ...context,
        code: CODES.INVALID_STAT_INITIAL_VALUE,
        severity: "error",
        message: `Stat "${stat.name}" has an invalid initial value.`,
        suggestion: "Use a finite initial value within the valid stat range.",
      });
    }

    // UNUSED STAT

    if (!usedStatIds.has(stat.id)) {
      issues.push({
        ...context,
        code: CODES.UNUSED_STAT,
        severity: "info",
        message: `Stat "${stat.name}" is not modified by any choice.`,
        suggestion:
          "Add a stat effect if this stat is intended to change during gameplay.",
      });
    }
  }

  return issues;
}
