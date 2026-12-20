import { useEffect, useState } from "react";

import { SlidersHorizontal, RotateCcw, Image } from "lucide-react";

import type {
  GameMedia,
  MediaDisplaySettings as DisplaySettings,
} from "../../../types/game";

import { updateSceneMediaDisplay } from "../../services/mediaAssignmentService";

import "../../styles/MediaDisplaySettings.css";

interface MediaDisplaySettingsProps {
  gameId: string;
  sceneId: string;
  media?: GameMedia;
}

const DEFAULT_SETTINGS: Required<DisplaySettings> = {
  fit: "cover",
  positionX: 50,
  positionY: 50,
  zoom: 1,
};

export default function MediaDisplaySettings({
  gameId,
  sceneId,
  media,
}: MediaDisplaySettingsProps) {
  const [settings, setSettings] = useState<Required<DisplaySettings>>({
    ...DEFAULT_SETTINGS,
    ...media?.display,
  });

  useEffect(() => {
    setSettings({
      ...DEFAULT_SETTINGS,
      ...media?.display,
    });
  }, [
    media?.url,
    media?.display?.fit,
    media?.display?.positionX,
    media?.display?.positionY,
    media?.display?.zoom,
  ]);

  if (!media) {
    return null;
  }

  function updateSettings(changes: Partial<DisplaySettings>) {
    const nextSettings = {
      ...settings,
      ...changes,
    };

    setSettings(nextSettings);

    updateSceneMediaDisplay(gameId, sceneId, nextSettings);
  }

  function resetSettings() {
    updateSettings(DEFAULT_SETTINGS);
  }

  const isDefault =
    settings.fit === DEFAULT_SETTINGS.fit &&
    settings.positionX === DEFAULT_SETTINGS.positionX &&
    settings.positionY === DEFAULT_SETTINGS.positionY &&
    settings.zoom === DEFAULT_SETTINGS.zoom;

  return (
    <section className="media-display-settings">
      <header className="media-display-heading">
        <div className="media-display-heading-icon">
          <SlidersHorizontal size={20} />
        </div>

        <div>
          <h3>Media Display Settings</h3>

          <p>Customize how media appears in this scene.</p>
        </div>
      </header>

      {/* FIT MODE */}

      <div className="media-display-field">
        <div className="media-display-field-heading">
          <label htmlFor="media-fit">Display Mode</label>

          <span>Media fitting behavior</span>
        </div>

        <select
          id="media-fit"
          value={settings.fit}
          onChange={(event) =>
            updateSettings({
              fit: event.target.value as "cover" | "contain",
            })
          }
        >
          <option value="cover">Cover - Fill frame</option>

          <option value="contain">Contain - Show entire media</option>
        </select>
      </div>

      {/* HORIZONTAL POSITION */}

      <div className="media-display-field">
        <div className="media-display-field-heading">
          <label htmlFor="media-position-x">Horizontal Position</label>

          <strong>{settings.positionX}%</strong>
        </div>

        <input
          id="media-position-x"
          type="range"
          min="0"
          max="100"
          step="1"
          value={settings.positionX}
          onChange={(event) =>
            updateSettings({
              positionX: Number(event.target.value),
            })
          }
        />

        <div className="media-display-range-labels">
          <span>Left</span>
          <span>Center</span>
          <span>Right</span>
        </div>
      </div>

      {/* VERTICAL POSITION */}

      <div className="media-display-field">
        <div className="media-display-field-heading">
          <label htmlFor="media-position-y">Vertical Position</label>

          <strong>{settings.positionY}%</strong>
        </div>

        <input
          id="media-position-y"
          type="range"
          min="0"
          max="100"
          step="1"
          value={settings.positionY}
          onChange={(event) =>
            updateSettings({
              positionY: Number(event.target.value),
            })
          }
        />

        <div className="media-display-range-labels">
          <span>Top</span>
          <span>Center</span>
          <span>Bottom</span>
        </div>
      </div>

      {/* ZOOM */}

      <div className="media-display-field">
        <div className="media-display-field-heading">
          <label htmlFor="media-zoom">Media Zoom</label>

          <strong>{Math.round(settings.zoom * 100)}%</strong>
        </div>

        <input
          id="media-zoom"
          type="range"
          min="1"
          max="2"
          step="0.05"
          value={settings.zoom}
          onChange={(event) =>
            updateSettings({
              zoom: Number(event.target.value),
            })
          }
        />

        <div className="media-display-range-labels">
          <span>100%</span>
          <span>150%</span>
          <span>200%</span>
        </div>
      </div>

      {/* INFORMATION */}

      <div className="media-display-info">
        <Image size={17} />

        <span>Changes are automatically saved to this scene.</span>
      </div>

      {/* RESET */}

      <button
        type="button"
        className="media-display-reset"
        disabled={isDefault}
        onClick={resetSettings}
      >
        <RotateCcw size={16} />
        Reset Display Settings
      </button>
    </section>
  );
}
