import { z } from "zod";

import type { Game } from "../../types/game";

// ==========================================
// COMMON SCHEMAS
// ==========================================

const finiteNumberSchema = z.number().finite();

const idSchema = z.string();

const textSchema = z.string();

// ==========================================
// GAME STATS
// ==========================================

export const gameStatsSchema = z.record(z.string(), finiteNumberSchema);

// ==========================================
// STAT DEFINITION
// ==========================================

export const statDefinitionSchema = z.strictObject({
  id: idSchema,

  name: textSchema,

  initialValue: finiteNumberSchema,

  min: finiteNumberSchema,

  max: finiteNumberSchema,
});

// ==========================================
// GAME MEDIA
// ==========================================

export const gameMediaSchema = z.strictObject({
  type: z.enum(["image", "video"]),
  mediaId: z.string().min(1).optional(),
  url: z.string(),
});

// ==========================================
// INTERACTION CONFIG
// ==========================================

export const interactionConfigSchema = z.discriminatedUnion("trigger", [
  z.strictObject({
    trigger: z.literal("immediate"),
  }),

  z.strictObject({
    trigger: z.literal("media-end"),
  }),

  z.strictObject({
    trigger: z.literal("timestamp"),

    timestamp: finiteNumberSchema,
  }),
]);

// ==========================================
// GAME CHOICE
// ==========================================

export const gameChoiceSchema = z.strictObject({
  id: idSchema,

  text: textSchema,

  nextSceneId: idSchema,

  effects: gameStatsSchema,
});

// ==========================================
// GAME SCENE
// ==========================================

export const gameSceneSchema = z.strictObject({
  id: idSchema,

  title: textSchema,

  description: textSchema,

  media: gameMediaSchema.optional(),

  waitForMediaEnd: z.boolean().optional(),

  interaction: interactionConfigSchema.optional(),

  choices: z.array(gameChoiceSchema),
});

// ==========================================
// GAME ENDING
// ==========================================

export const gameEndingSchema = z.strictObject({
  id: idSchema,

  title: textSchema,

  description: textSchema,

  rank: z.string(),

  lesson: textSchema,

  media: gameMediaSchema.optional(),
});

// ==========================================
// ROOT GAME SCHEMA
// ==========================================

export const gameSchema = z.strictObject({
  id: idSchema,

  title: textSchema,

  description: textSchema,

  startSceneId: idSchema,

  stats: z.array(statDefinitionSchema),

  scenes: z.array(gameSceneSchema),

  endings: z.array(gameEndingSchema),
}) satisfies z.ZodType<Game>;

// ==========================================
// INFERRED TYPES
// ==========================================

export type GameSchemaOutput = z.infer<typeof gameSchema>;
