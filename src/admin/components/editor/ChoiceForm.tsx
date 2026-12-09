import { useState } from "react";

import type { FormEvent } from "react";

import { Save, Plus, GitBranch, SlidersHorizontal } from "lucide-react";

import type { Game, GameChoice } from "../../../types/game";

import type { ChoiceFormData, ChoiceFormMode } from "../../types/admin";

interface ChoiceFormProps {
  game: Game;

  sceneId: string;

  mode: ChoiceFormMode;

  choice?: GameChoice;

  onSave: (data: ChoiceFormData) => void;

  onCancel: () => void;
}

export default function ChoiceForm({
  game,
  sceneId,
  mode,
  choice,
  onSave,
  onCancel,
}: ChoiceFormProps) {
  const [text, setText] = useState(choice?.text ?? "");

  const [nextSceneId, setNextSceneId] = useState(choice?.nextSceneId ?? "");

  const [effects, setEffects] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      game.stats.map((stat) => [
        stat.id,
        String(choice?.effects[stat.id] ?? 0),
      ]),
    ),
  );

  const [error, setError] = useState("");

  const isSelfLoop = nextSceneId === sceneId;

  const destinationExists =
    game.scenes.some((scene) => scene.id === nextSceneId) ||
    game.endings.some((ending) => ending.id === nextSceneId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!text.trim()) {
      setError("Choice text is required.");
      return;
    }

    if (!destinationExists) {
      setError("Please select a valid destination.");
      return;
    }

    const parsedEffects: Record<string, number> = {};

    for (const stat of game.stats) {
      const rawValue = effects[stat.id]?.trim() ?? "";

      if (!rawValue) {
        setError(`Enter a valid value for ${stat.name}.`);
        return;
      }

      const value = Number(rawValue);

      if (!Number.isFinite(value)) {
        setError(`Invalid effect for ${stat.name}.`);
        return;
      }

      if (value !== 0) {
        parsedEffects[stat.id] = value;
      }
    }

    try {
      onSave({
        text: text.trim(),
        nextSceneId,
        effects: parsedEffects,
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save choice.",
      );
    }
  }

  return (
    <form className="choice-form" onSubmit={handleSubmit}>
      <div className="choice-form-heading">
        <GitBranch size={19} />

        <h3>{mode === "create" ? "Create Choice" : "Edit Choice"}</h3>
      </div>

      <div className="admin-form-field">
        <label htmlFor="choice-text">Choice Text *</label>

        <textarea
          id="choice-text"
          rows={3}
          maxLength={500}
          required
          autoFocus
          value={text}
          placeholder="What can the player choose?"
          onChange={(event) => {
            setText(event.target.value);
            setError("");
          }}
        />

        <span className="admin-field-counter">{text.length}/500</span>
      </div>

      <div className="admin-form-field">
        <label htmlFor="choice-destination">Destination Node *</label>

        <select
          id="choice-destination"
          required
          value={nextSceneId}
          onChange={(event) => {
            setNextSceneId(event.target.value);
            setError("");
          }}
        >
          <option value="">Select a destination</option>

          <optgroup label="Scenes">
            {game.scenes.map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.title}
                {scene.id === sceneId ? " (Current Scene)" : ""}
              </option>
            ))}
          </optgroup>

          {game.endings.length > 0 && (
            <optgroup label="Endings">
              {game.endings.map((ending) => (
                <option key={ending.id} value={ending.id}>
                  {ending.title} — Rank {ending.rank}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <span className="editor-field-hint">
          Select where the player goes after choosing this option.
        </span>
      </div>

      {isSelfLoop && (
        <div className="choice-warning">
          This choice returns to the current scene. Make sure the player has
          another way to continue.
        </div>
      )}

      <section className="choice-effects-section">
        <div className="choice-form-heading">
          <SlidersHorizontal size={18} />

          <h3>Stat Effects</h3>
        </div>

        <p className="editor-section-description">
          Positive values increase a stat. Negative values decrease it. Zero
          means no change.
        </p>

        {game.stats.length === 0 ? (
          <div className="editor-placeholder">
            No stats configured for this game.
          </div>
        ) : (
          <div className="choice-effects-list">
            {game.stats.map((stat, index) => (
              <div className="choice-effect-row" key={stat.id}>
                <div className="choice-effect-info">
                  <label htmlFor={`choice-effect-${index}`}>{stat.name}</label>

                  <span>
                    Range: {stat.min} – {stat.max}
                  </span>
                </div>

                <input
                  id={`choice-effect-${index}`}
                  type="number"
                  step="any"
                  required
                  value={effects[stat.id] ?? "0"}
                  onChange={(event) => {
                    setEffects((previous) => ({
                      ...previous,

                      [stat.id]: event.target.value,
                    }));

                    setError("");
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="choice-form-footer">
        <button
          type="button"
          className="admin-button admin-button-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="admin-button admin-button-primary"
          disabled={!text.trim() || !destinationExists}
        >
          {mode === "create" ? <Plus size={17} /> : <Save size={17} />}

          {mode === "create" ? "Create Choice" : "Save Choice"}
        </button>
      </div>
    </form>
  );
}
