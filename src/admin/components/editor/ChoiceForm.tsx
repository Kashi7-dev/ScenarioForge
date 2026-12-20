import { useState } from "react";
import type { FormEvent } from "react";

import {
  Save,
  Plus,
  GitBranch,
  SlidersHorizontal,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import type {
  Game,
  GameChoice,
  ChoiceCondition,
  ChoiceConditionOperator,
} from "../../../types/game";

import type { ChoiceFormData, ChoiceFormMode } from "../../types/admin";

interface ChoiceFormProps {
  game: Game;
  sceneId: string;
  mode: ChoiceFormMode;
  choice?: GameChoice;
  onSave: (data: ChoiceFormData) => void;
  onCancel: () => void;
}

const OPERATORS: {
  value: ChoiceConditionOperator;
  label: string;
}[] = [
  { value: ">=", label: "≥ Greater than or equal" },
  { value: "<=", label: "≤ Less than or equal" },
  { value: ">", label: "> Greater than" },
  { value: "<", label: "< Less than" },
  { value: "==", label: "= Equal to" },
  { value: "!=", label: "≠ Not equal to" },
];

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

  const [conditions, setConditions] = useState<ChoiceCondition[]>(
    () =>
      choice?.conditions?.map((condition) => ({
        ...condition,
      })) ?? [],
  );

  const [error, setError] = useState("");

  const isSelfLoop = nextSceneId === sceneId;

  const destinationExists =
    game.scenes.some((scene) => scene.id === nextSceneId) ||
    game.endings.some((ending) => ending.id === nextSceneId);

  function addCondition() {
    if (game.stats.length === 0) {
      setError("Create at least one stat before adding conditions.");
      return;
    }

    const defaultStat = game.stats[0];

    if (!defaultStat) return;

    setConditions((previous) => [
      ...previous,
      {
        statId: defaultStat.id,
        operator: ">=",
        value: defaultStat.min,
      },
    ]);

    setError("");
  }

  function updateCondition(index: number, updates: Partial<ChoiceCondition>) {
    setConditions((previous) =>
      previous.map((condition, conditionIndex) =>
        conditionIndex === index ? { ...condition, ...updates } : condition,
      ),
    );

    setError("");
  }

  function removeCondition(index: number) {
    setConditions((previous) =>
      previous.filter((_, conditionIndex) => conditionIndex !== index),
    );

    setError("");
  }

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

    // Validate conditions before saving.
    for (const condition of conditions) {
      const statExists = game.stats.some(
        (stat) => stat.id === condition.statId,
      );

      if (!statExists) {
        setError("A condition references an unavailable stat.");
        return;
      }

      if (!Number.isFinite(condition.value)) {
        setError("All condition values must be valid numbers.");
        return;
      }
    }

    try {
      onSave({
        text: text.trim(),
        nextSceneId,
        effects: parsedEffects,
        conditions: conditions.map((condition) => ({
          ...condition,
        })),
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

      {/* CHOICE TEXT */}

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

      {/* DESTINATION */}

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

      {/* STAT EFFECTS */}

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

      {/* CONDITIONAL CHOICES */}

      <section className="choice-conditions-section">
        <div className="choice-form-heading">
          <ShieldCheck size={18} />
          <h3>Unlock Conditions</h3>
        </div>

        <p className="editor-section-description">
          Define the requirements a player must satisfy before this choice
          becomes available. All conditions must be true.
        </p>

        <div className="choice-conditions-summary">
          {conditions.length === 0
            ? "This choice is always available."
            : `${conditions.length} condition(s) configured. All must be satisfied.`}
        </div>

        {conditions.length > 0 && (
          <div className="choice-conditions-list">
            {conditions.map((condition, index) => (
              <div
                className="choice-condition-row"
                key={`${index}-${condition.statId}`}
              >
                <div className="choice-condition-header">
                  <span>Condition {index + 1}</span>

                  <button
                    type="button"
                    className="choice-condition-remove"
                    onClick={() => removeCondition(index)}
                    aria-label={`Remove condition ${index + 1}`}
                    title="Remove condition"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="choice-condition-fields">
                  <div className="admin-form-field">
                    <label htmlFor={`condition-stat-${index}`}>Stat</label>

                    <select
                      id={`condition-stat-${index}`}
                      value={condition.statId}
                      onChange={(event) =>
                        updateCondition(index, {
                          statId: event.target.value,
                        })
                      }
                    >
                      {game.stats.map((stat) => (
                        <option key={stat.id} value={stat.id}>
                          {stat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-form-field">
                    <label htmlFor={`condition-operator-${index}`}>
                      Operator
                    </label>

                    <select
                      id={`condition-operator-${index}`}
                      value={condition.operator}
                      onChange={(event) =>
                        updateCondition(index, {
                          operator: event.target
                            .value as ChoiceConditionOperator,
                        })
                      }
                    >
                      {OPERATORS.map((operator) => (
                        <option key={operator.value} value={operator.value}>
                          {operator.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-form-field">
                    <label htmlFor={`condition-value-${index}`}>
                      Required Value
                    </label>

                    <input
                      id={`condition-value-${index}`}
                      type="number"
                      step="any"
                      required
                      value={condition.value}
                      onChange={(event) =>
                        updateCondition(index, {
                          value:
                            event.target.value === ""
                              ? Number.NaN
                              : Number(event.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                {game.stats
                  .filter((stat) => stat.id === condition.statId)
                  .map((stat) => (
                    <span className="editor-field-hint" key={stat.id}>
                      {stat.name} range: {stat.min} – {stat.max}
                    </span>
                  ))}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          className="admin-button admin-button-secondary choice-add-condition"
          onClick={addCondition}
          disabled={game.stats.length === 0}
        >
          <Plus size={16} />
          Add Condition
        </button>
      </section>

      {/* ERROR */}

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      {/* FOOTER */}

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
