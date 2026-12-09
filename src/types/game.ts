export type GameStats = Record<string, number>;

export interface StatDefinition {
  id: string;
  name: string;
  initialValue: number;
  min: number;
  max: number;
}

export interface GameMedia {
  type: "image" | "video";

  url: string;

  /**
   * Stable reference to a Media Library asset.
   *
   * Optional for legacy games and external media.
   */
  mediaId?: string;
}

export interface GameChoice {
  id: string;
  text: string;
  nextSceneId: string;
  effects: GameStats;
}
export type InteractionConfig =
  | { trigger: "immediate" }
  | { trigger: "media-end" }
  | {
      trigger: "timestamp";
      timestamp: number;
    };
export interface GameScene {
  id: string;
  title: string;
  description: string;

  media?: GameMedia;

  waitForMediaEnd?: boolean;

  interaction?: InteractionConfig;

  choices: GameChoice[];
}

export interface GameEnding {
  id: string;
  title: string;
  description: string;
  rank: string;
  lesson: string;
  media?: GameMedia;
}

export interface Game {
  id: string;
  title: string;
  description: string;
  startSceneId: string;
  stats: StatDefinition[];
  scenes: GameScene[];
  endings: GameEnding[];
}
