import { create } from "zustand";

import type { MediaAsset, MediaUrlFormData } from "../types/media";

import {
  createLocalMedia,
  createUrlMedia,
  releaseMedia,
} from "../services/mediaService";

import { validateMediaName } from "../utils/mediaValidation";

import { mediaPersistenceService } from "../../persistence/services/mediaPersistenceService";
import { useGameStore } from "./useGameStore";
import { getMediaReferencesForAsset } from "../services/mediaReferenceService";
// ==========================================
// MEDIA STORE INTERFACE
// ==========================================

interface MediaStore {
  assets: MediaAsset[];

  addLocalMedia: (file: File) => Promise<string>;

  addUrlMedia: (data: MediaUrlFormData) => Promise<string>;

  renameMedia: (mediaId: string, name: string) => Promise<void>;

  deleteMedia: (mediaId: string) => Promise<void>;

  hydrateMedia: () => Promise<void>;

  getMediaById: (mediaId: string) => MediaAsset | undefined;

  getMediaByUrl: (url: string) => MediaAsset | undefined;
}

// ==========================================
// MEDIA STORE OPERATION QUEUE
// ==========================================

let operationTail: Promise<void> = Promise.resolve();

function enqueueMediaOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = operationTail.then(operation);

  operationTail = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function requireMedia(assets: MediaAsset[], mediaId: string): MediaAsset {
  const asset = assets.find((item) => item.id === mediaId);

  if (!asset) {
    throw new Error("Media asset not found.");
  }

  return asset;
}

// ==========================================
// ZUSTAND MEDIA STORE
// ==========================================

export const useMediaStore = create<MediaStore>((set, get) => ({
  // INITIAL STATE

  assets: [],

  // ======================================
  // ADD LOCAL MEDIA
  // ======================================

  addLocalMedia: (file) =>
    enqueueMediaOperation(async () => {
      const asset = createLocalMedia(file);

      try {
        await mediaPersistenceService.saveLocalAsset(asset, file);
      } catch (error) {
        // Release temporary resources
        // when persistence fails.

        releaseMedia(asset);

        throw error;
      }

      // Publish only after persistence
      // has completed successfully.

      set((state) => ({
        assets: [...state.assets, asset],
      }));

      return asset.id;
    }),

  // ======================================
  // ADD MEDIA FROM URL
  // ======================================

  addUrlMedia: (data) => {
    const input = { ...data };

    return enqueueMediaOperation(async () => {
      const asset = createUrlMedia(input);

      const existingAsset = get().assets.find((item) => item.url === asset.url);

      if (existingAsset) {
        throw new Error("This media URL already exists.");
      }

      await mediaPersistenceService.saveUrlAsset(asset);

      set((state) => ({
        assets: [...state.assets, asset],
      }));

      return asset.id;
    });
  },

  // ======================================
  // RENAME MEDIA
  // ======================================

  renameMedia: (mediaId, name) =>
    enqueueMediaOperation(async () => {
      const asset = requireMedia(get().assets, mediaId);

      const validation = validateMediaName(name);

      if (!validation.valid) {
        throw new Error(validation.error || "Invalid media name.");
      }

      const normalizedName = name.trim();

      if (asset.name === normalizedName) {
        return;
      }

      await mediaPersistenceService.renameAsset(mediaId, normalizedName);

      set((state) => ({
        assets: state.assets.map((item) =>
          item.id === mediaId
            ? {
                ...item,
                name: normalizedName,
              }
            : item,
        ),
      }));
    }),

  // ======================================
  // DELETE MEDIA
  // ======================================

  deleteMedia: (mediaId) =>
    enqueueMediaOperation(async () => {
      // 1. Verify that the media asset exists
      const asset = requireMedia(get().assets, mediaId);

      // 2. Get the latest game data
      const games = useGameStore.getState().games;

      // 3. Check whether the asset is referenced by Scenes or Endings
      const references = getMediaReferencesForAsset(games, asset);

      if (references.length > 0) {
        throw new Error(
          `Cannot delete "${asset.name}": it is used by ` +
            `${references.length} scene or ending reference(s).`,
        );
      }

      // 4. Delete the persistent record first
      await mediaPersistenceService.deleteAsset(mediaId);

      // 5. Remove the asset from Zustand state
      set((state) => ({
        assets: state.assets.filter((item) => item.id !== mediaId),
      }));

      // 6. Release its Object URL after successful deletion
      releaseMedia(asset);
    }),

  // ======================================
  // HYDRATE MEDIA
  // ======================================

  hydrateMedia: () =>
    enqueueMediaOperation(async () => {
      const assets = await mediaPersistenceService.hydrate();

      set({
        assets,
      });
    }),

  // ======================================
  // GET MEDIA BY ID
  // ======================================

  getMediaById: (mediaId) => {
    return get().assets.find((asset) => asset.id === mediaId);
  },

  // ======================================
  // GET MEDIA BY URL
  // ======================================

  getMediaByUrl: (url) => {
    return get().assets.find((asset) => asset.url === url);
  },
}));
