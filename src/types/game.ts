export type GameStats = Record<string, number>;

// ==========================================
// GAME DISPLAY MODE
// ==========================================

export type GameDisplayMode = "portrait" | "landscape";

// ==========================================
// STAT DEFINITION
// ==========================================

export interface StatDefinition {
  id: string;
  name: string;
  initialValue: number;
  min: number;
  max: number;
}
// ==========================================
// MEDIA DISPLAY SETTINGS
// ==========================================

export type MediaFitMode = "cover" | "contain";

export interface MediaDisplaySettings {
  fit?: MediaFitMode;

  /**
   * Horizontal position: 0 = left, 50 = center, 100 = right.
   */
  positionX?: number;

  /**
   * Vertical position: 0 = top, 50 = center, 100 = bottom.
   */
  positionY?: number;

  /**
   * Zoom level: 1 = normal, 2 = 2x.
   */
  zoom?: number;
}

export interface MediaDisplaySettings {
  fit?: MediaFitMode;
  positionX?: number;
  positionY?: number;
  zoom?: number;
}
// ==========================================
// GAME MEDIA
// ==========================================

export interface GameMedia {
  type: "image" | "video";
  url: string;

  /**
   * Stable reference to a Media Library asset.
   */
  mediaId?: string;

  /**
   * Per-media display and cropping configuration.
   */

  display?: MediaDisplaySettings;
}

// ==========================================
// CHOICE CONDITIONS
// ==========================================

export type ChoiceConditionOperator = ">=" | "<=" | ">" | "<" | "==" | "!=";

export interface ChoiceCondition {
  statId: string;
  operator: ChoiceConditionOperator;
  value: number;
}

// ==========================================
// GAME CHOICE
// ==========================================

export interface GameChoice {
  id: string;
  text: string;
  nextSceneId: string;

  effects: GameStats;

  /**
   * All conditions must be satisfied.
   * Empty or omitted conditions mean always available.
   */
  conditions?: ChoiceCondition[];
}

// ==========================================
// INTERACTION
// ==========================================

export type InteractionConfig =
  | { trigger: "immediate" }
  | { trigger: "media-end" }
  | {
      trigger: "timestamp";
      timestamp: number;
    };

// ==========================================
// SCENE
// ==========================================

export interface GameScene {
  id: string;
  title: string;
  description: string;

  media?: GameMedia;

  waitForMediaEnd?: boolean;

  interaction?: InteractionConfig;

  choices: GameChoice[];
}

// ==========================================
// ENDING
// ==========================================

export interface GameEnding {
  id: string;
  title: string;
  description: string;
  rank: string;
  lesson: string;

  media?: GameMedia;
}

// ==========================================
// GAME
// ==========================================

export interface Game {
  id: string;
  title: string;
  description: string;

  /**
   * Controls the player frame orientation.
   *
   * portrait  = 9:16 mobile-first layout
   * landscape = 16:9 desktop-first layout
   *
   * Optional for backward compatibility with
   * games created before this feature.
   */
  displayMode?: GameDisplayMode;

  startSceneId: string;

  stats: StatDefinition[];

  scenes: GameScene[];

  endings: GameEnding[];
}
