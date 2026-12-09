import { z } from "zod";

import { DOCUMENT_FORMAT, CURRENT_SCHEMA_VERSION } from "../constants";

import { gameSchema } from "./gameSchema";

// ==========================================
// DOCUMENT HEADER
// ==========================================

export const documentHeaderSchema = z.object({
  format: z.literal(DOCUMENT_FORMAT),

  schemaVersion: z.number().int().positive(),
});

// ==========================================
// SCENARIOFORGE DOCUMENT V1
// ==========================================

export const documentV1Schema = z.strictObject({
  format: z.literal(DOCUMENT_FORMAT),

  schemaVersion: z.literal(1),

  exportedAt: z.iso.datetime(),

  game: gameSchema,
});

// ==========================================
// CURRENT DOCUMENT SCHEMA
// ==========================================

export const currentDocumentSchema = documentV1Schema;

// ==========================================
// DOCUMENT CREATION
// ==========================================

export function createDocument(
  game: z.infer<typeof gameSchema>,
): z.infer<typeof currentDocumentSchema> {
  return currentDocumentSchema.parse({
    format: DOCUMENT_FORMAT,

    schemaVersion: CURRENT_SCHEMA_VERSION,

    exportedAt: new Date().toISOString(),

    game,
  });
}
