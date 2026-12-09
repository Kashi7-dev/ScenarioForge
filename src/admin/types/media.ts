export type MediaType = "image" | "video";

export type MediaSource = "local" | "remote" | "public";

export interface MediaAsset {
  id: string;

  name: string;

  type: MediaType;

  source: MediaSource;

  url: string;

  mimeType?: string;

  size?: number;

  createdAt: string;
}

export interface MediaUrlFormData {
  name: string;

  type: MediaType;

  url: string;
}

export type MediaFilter = "all" | "image" | "video";

export interface MediaValidationResult {
  valid: boolean;

  error?: string;
}
