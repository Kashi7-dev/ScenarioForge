import { FolderOpen } from "lucide-react";

import type { MediaAsset } from "../../types/media";

import MediaCard from "./MediaCard";

interface MediaGridProps {
  assets: MediaAsset[];

  getUsageCount: (asset: MediaAsset) => number;

  onPreview: (mediaId: string) => void;

  onRename: (mediaId: string) => void;

  onDelete: (mediaId: string) => void;
}

export default function MediaGrid({
  assets,
  getUsageCount,
  onPreview,
  onRename,
  onDelete,
}: MediaGridProps) {
  if (assets.length === 0) {
    return (
      <div className="media-empty-state">
        <FolderOpen size={52} />

        <h3>No media found</h3>

        <p>Add new media or change your search filters.</p>
      </div>
    );
  }

  return (
    <div className="media-grid">
      {assets.map((asset) => (
        <MediaCard
          key={asset.id}
          asset={asset}
          usageCount={getUsageCount(asset)}
          onPreview={() => onPreview(asset.id)}
          onRename={() => onRename(asset.id)}
          onDelete={() => onDelete(asset.id)}
        />
      ))}
    </div>
  );
}
