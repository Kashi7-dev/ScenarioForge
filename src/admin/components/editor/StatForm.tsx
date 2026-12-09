import { useState } from "react";

import type { FormEvent } from "react";

import { Save, Plus, SlidersHorizontal } from "lucide-react";

import type { StatDefinition } from "../../../types/game";

import type { StatFormData, StatFormMode } from "../../types/admin";

interface StatFormProps {
  mode: StatFormMode;

  stat?: StatDefinition;

  existingIds: string[];

  onSave: (data: StatFormData) => void;

  onCancel: () => void;
}

export default function StatForm({
  mode,
  stat,
  existingIds,
  onSave,
  onCancel,
}: StatFormProps) {
  const [id, setId] = useState(stat?.id ?? "");

  const [name, setName] = useState(stat?.name ?? "");

  const [min, setMin] = useState(String(stat?.min ?? 0));

  const [max, setMax] = useState(String(stat?.max ?? 100));

  const [initialValue, setInitialValue] = useState(
    String(stat?.initialValue ?? 50),
  );

  const [error, setError] = useState("");

  const minValue = Number(min);

  const maxValue = Number(max);

  const initial = Number(initialValue);

  const validNumbers =
    min.trim() !== "" &&
    max.trim() !== "" &&
    initialValue.trim() !== "" &&
    Number.isFinite(minValue) &&
    Number.isFinite(maxValue) &&
    Number.isFinite(initial);

  const validRange =
    validNumbers &&
    maxValue > minValue &&
    Number.isFinite(maxValue - minValue) &&
    initial >= minValue &&
    initial <= maxValue;

  const validId = /^[a-z][a-z0-9_]{0,49}$/.test(id.trim());

  const duplicateId = existingIds.some(
    (existingId) => existingId === id.trim() && existingId !== stat?.id,
  );

  const canSave =
    validId && !duplicateId && name.trim().length > 0 && validRange;

  const percentage = validRange
    ? ((initial - minValue) / (maxValue - minValue)) * 100
    : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSave) {
      setError("Please enter a valid stat configuration.");

      return;
    }

    try {
      onSave({
        id: id.trim(),
        name: name.trim(),
        min: minValue,
        max: maxValue,
        initialValue: initial,
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save stat.");
    }
  }

  return (
    <form className="stat-form" onSubmit={handleSubmit}>
      <div className="stat-section-heading">
        <SlidersHorizontal size={20} />

        <h3>{mode === "create" ? "Create Stat" : "Edit Stat"}</h3>
      </div>

      <div className="admin-form-field">
        <label htmlFor="stat-name">Stat Name *</label>

        <input
          id="stat-name"
          required
          maxLength={100}
          autoFocus
          value={name}
          placeholder="e.g. Communication"
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
        />
      </div>

      <div className="admin-form-field">
        <label htmlFor="stat-id">Stat ID *</label>

        <input
          id="stat-id"
          required
          maxLength={50}
          readOnly={mode === "edit"}
          value={id}
          placeholder="e.g. communication"
          className={mode === "edit" ? "editor-readonly-input" : ""}
          onChange={(event) => {
            setId(event.target.value);
            setError("");
          }}
        />

        <span className="editor-field-hint">
          {mode === "edit"
            ? "Stat ID cannot be changed."
            : "Use lowercase letters, numbers and underscores."}
        </span>

        {id.length > 0 && !validId && (
          <span className="stat-field-error">Invalid stat ID format.</span>
        )}

        {duplicateId && (
          <span className="stat-field-error">This stat ID already exists.</span>
        )}
      </div>

      <div className="stat-range-fields">
        <div className="admin-form-field">
          <label htmlFor="stat-min">Minimum Value *</label>

          <input
            id="stat-min"
            type="number"
            step="any"
            required
            value={min}
            onChange={(event) => {
              setMin(event.target.value);
              setError("");
            }}
          />
        </div>

        <div className="admin-form-field">
          <label htmlFor="stat-max">Maximum Value *</label>

          <input
            id="stat-max"
            type="number"
            step="any"
            required
            value={max}
            onChange={(event) => {
              setMax(event.target.value);
              setError("");
            }}
          />
        </div>
      </div>

      <div className="admin-form-field">
        <label htmlFor="stat-initial">Initial Value *</label>

        <input
          id="stat-initial"
          type="number"
          step="any"
          required
          value={initialValue}
          onChange={(event) => {
            setInitialValue(event.target.value);

            setError("");
          }}
        />

        <span className="editor-field-hint">
          The value when a new game begins.
        </span>
      </div>

      {!validRange && (
        <div className="stat-field-error" role="status">
          Maximum must be greater than minimum, and initial value must be within
          the configured range.
        </div>
      )}

      <section className="stat-preview">
        <span className="stat-preview-label">LIVE PREVIEW</span>

        <div className="stat-preview-header">
          <strong>{name || "Stat Name"}</strong>

          <strong>{validNumbers ? initial : "—"}</strong>
        </div>

        <div
          className="stat-progress-track"
          role="progressbar"
          aria-label="Initial stat value preview"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
        >
          <div
            className="stat-progress-fill"
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>

        <div className="stat-range-labels">
          <span>Min: {min}</span>

          <span>Max: {max}</span>
        </div>
      </section>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="stat-form-actions">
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
          disabled={!canSave}
        >
          {mode === "create" ? <Plus size={17} /> : <Save size={17} />}

          {mode === "create" ? "Create Stat" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
