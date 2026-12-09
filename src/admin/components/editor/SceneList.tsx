import { Plus, Layers, Flag, Image, Video, GitBranch } from "lucide-react";

import type { GameScene } from "../../../types/game";

interface SceneListProps {
  scenes: GameScene[];

  selectedSceneId: string | null;

  startSceneId: string;

  onSelect: (sceneId: string) => void;

  onCreate: () => void;
}

export default function SceneList({
  scenes,
  selectedSceneId,
  startSceneId,
  onSelect,
  onCreate,
}: SceneListProps) {
  return (
    <aside className="editor-scene-list" aria-label="Game scenes">
      <div className="editor-scene-list-header">
        <div>
          <h2>Scenes</h2>

          <span>{scenes.length} situations</span>
        </div>

        <button
          type="button"
          className="admin-icon-button"
          aria-label="Create scene"
          title="Create scene"
          onClick={onCreate}
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="editor-scene-items">
        {scenes.length === 0 && (
          <div className="editor-scene-list-empty">
            <Layers size={32} />

            <p>No scenes yet</p>

            <span>Create your first scene.</span>
          </div>
        )}

        {scenes.map((scene, index) => {
          const isSelected = scene.id === selectedSceneId;

          const isStart = scene.id === startSceneId;

          return (
            <button
              type="button"
              key={scene.id}
              className={`editor-scene-item ${
                isSelected ? "editor-scene-item-active" : ""
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelect(scene.id)}
            >
              <div className="editor-scene-item-top">
                <span className="editor-scene-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                {isStart && (
                  <span className="editor-start-badge">
                    <Flag size={12} />
                    Start
                  </span>
                )}
              </div>

              <strong>{scene.title}</strong>

              <div className="editor-scene-item-meta">
                <span>
                  <GitBranch size={13} />
                  {scene.choices.length} Choices
                </span>

                {scene.media?.type === "image" && <Image size={15} />}

                {scene.media?.type === "video" && <Video size={15} />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="editor-scene-list-footer">
        <button
          type="button"
          className="admin-button admin-button-secondary"
          onClick={onCreate}
        >
          <Plus size={17} />
          Add Scene
        </button>
      </div>
    </aside>
  );
}
