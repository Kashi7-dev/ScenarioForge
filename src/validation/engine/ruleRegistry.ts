import type { RegisteredValidationRule } from "./types";

import { validateGameRules } from "../rules/gameRules";

import { validateSceneRules } from "../rules/sceneRules";

import { validateChoiceRules } from "../rules/choiceRules";

import { validateEndingRules } from "../rules/endingRules";

import { validateStatRules } from "../rules/statRules";

import { validateReachabilityRules } from "../rules/reachabilityRules";

import { validateGraphSafetyRules } from "../rules/graphSafetyRules";

import { validateMediaRules } from "../rules/mediaRules";

// ==========================================
// DEFAULT RULE REGISTRY
// ==========================================

export const DEFAULT_VALIDATION_RULES: readonly RegisteredValidationRule[] = [
  // STRUCTURAL RULES

  {
    id: "game-structure",

    name: "Game Structure",

    phase: "structural",

    validate: ({ game }) => validateGameRules(game),
  },

  {
    id: "scene-structure",

    name: "Scene Structure",

    phase: "structural",

    validate: ({ game }) => validateSceneRules(game),
  },

  {
    id: "choice-structure",

    name: "Choice Structure",

    phase: "structural",

    validate: ({ game }) => validateChoiceRules(game),
  },

  {
    id: "ending-structure",

    name: "Ending Structure",

    phase: "structural",

    validate: ({ game }) => validateEndingRules(game),
  },

  {
    id: "stat-structure",

    name: "Stat Definitions",

    phase: "structural",

    validate: ({ game }) => validateStatRules(game),
  },

  // GRAPH RULES

  {
    id: "graph-reachability",

    name: "Graph Reachability",

    phase: "graph",

    validate: (context) =>
      context.graph ? validateReachabilityRules(context.game, context) : [],
  },

  {
    id: "graph-safety",

    name: "Graph Safety",

    phase: "graph",

    validate: (context) =>
      context.graph ? validateGraphSafetyRules(context.game, context) : [],
  },

  // MEDIA RULES

  {
    id: "media-interaction",

    name: "Media and Interaction",

    phase: "media",

    validate: ({ game }) => validateMediaRules(game),
  },
];

// ==========================================
// RULE REGISTRY CLASS
// ==========================================

export class ValidationRuleRegistry {
  private readonly rules = new Map<string, RegisteredValidationRule>();

  constructor(
    initialRules: readonly RegisteredValidationRule[] = DEFAULT_VALIDATION_RULES,
  ) {
    for (const rule of initialRules) {
      this.register(rule);
    }
  }

  register(rule: RegisteredValidationRule): void {
    if (!rule.id.trim()) {
      throw new Error("Validation rule ID is required.");
    }

    if (this.rules.has(rule.id)) {
      throw new Error(`Validation rule "${rule.id}" already exists.`);
    }

    this.rules.set(rule.id, rule);
  }

  unregister(ruleId: string): boolean {
    return this.rules.delete(ruleId);
  }

  getRule(ruleId: string): RegisteredValidationRule | undefined {
    return this.rules.get(ruleId);
  }

  getRules(): RegisteredValidationRule[] {
    return Array.from(this.rules.values());
  }

  hasRule(ruleId: string): boolean {
    return this.rules.has(ruleId);
  }

  get size(): number {
    return this.rules.size;
  }
}
