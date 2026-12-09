import { useState } from "react";
import type { GameScene } from "../types/game";

interface SceneRendererProps {
  scene: GameScene;
  onMediaEnd?: () => void;
}

export default function SceneRenderer({
  scene,
  onMediaEnd,
}: SceneRendererProps) {
  const [mediaError, setMediaError] = useState(false);

  const media = scene.media;

  return (
    <section className="scene-card">
      {media && (
        <div className="scene-media">
          {mediaError ? (
            <div className="media-fallback">
              <p>Không thể tải hình ảnh hoặc video.</p>
              <p>Bạn vẫn có thể đọc tình huống bên dưới.</p>
            </div>
          ) : media.type === "image" ? (
            <img
              src={media.url}
              alt={scene.title}
              onError={() => setMediaError(true)}
            />
          ) : (
            <video
              src={media.url}
              controls
              playsInline
              preload="metadata"
              onEnded={onMediaEnd}
              onError={() => setMediaError(true)}
            />
          )}
        </div>
      )}

      <div className="scene-content">
        <span className="scene-label">TÌNH HUỐNG</span>

        <h2>{scene.title}</h2>

        <p>{scene.description}</p>
      </div>
    </section>
  );
}
