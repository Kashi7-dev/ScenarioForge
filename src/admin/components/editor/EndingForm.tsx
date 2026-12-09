import { useState } from "react";

import type { FormEvent } from "react";

import { Flag, Save, Plus } from "lucide-react";

import type { GameEnding } from "../../../types/game";

import type {
  EndingFormData,
  EndingFormMode,
  EndingRank,
} from "../../types/admin";

interface EndingFormProps {
  mode: EndingFormMode;

  ending?: GameEnding;

  onSave: (data: EndingFormData) => void;

  onCancel: () => void;
}

const ranks: EndingRank[] = ["S", "A", "B", "C", "D"];

export default function EndingForm({
  mode,
  ending,
  onSave,
  onCancel,
}: EndingFormProps) {
  const [title, setTitle] = useState(ending?.title ?? "");

  const [description, setDescription] = useState(ending?.description ?? "");

  const [lesson, setLesson] = useState(ending?.lesson ?? "");

  const [rank, setRank] = useState<EndingRank>(
    ranks.includes(ending?.rank as EndingRank)
      ? (ending?.rank as EndingRank)
      : "A",
  );

  const [error, setError] = useState("");

  const isValid =
    title.trim().length > 0 &&
    description.trim().length > 0 &&
    lesson.trim().length > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValid) {
      setError("Please complete all required fields.");

      return;
    }

    try {
      onSave({
        title: title.trim(),
        description: description.trim(),
        rank,
        lesson: lesson.trim(),
      });

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save ending.",
      );
    }
  }

  return (
    <form className="ending-form" onSubmit={handleSubmit}>
      <div className="ending-section-heading">
        <Flag size={20} />

        <h3>{mode === "create" ? "Create Ending" : "Edit Ending"}</h3>
      </div>

      <div className="admin-form-field">
        <label htmlFor="ending-title">Ending Title *</label>

        <input
          id="ending-title"
          type="text"
          required
          maxLength={100}
          value={title}
          placeholder="Enter ending title"
          onChange={(event) => setTitle(event.target.value)}
        />

        <span className="admin-field-counter">{title.length}/100</span>
      </div>

      <fieldset className="ending-rank-field">
        <legend>Ending Rank *</legend>

        <div className="ending-rank-options">
          {ranks.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={rank === item}
              aria-label={`Rank ${item}`}
              className={
                `ending-rank-option rank-${item} ` +
                (rank === item ? "is-selected" : "")
              }
              onClick={() => setRank(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="admin-form-field">
        <label htmlFor="ending-description">Description *</label>

        <textarea
          id="ending-description"
          rows={5}
          required
          maxLength={2000}
          value={description}
          placeholder="Describe the outcome..."
          onChange={(event) => setDescription(event.target.value)}
        />

        <span className="admin-field-counter">{description.length}/2000</span>
      </div>

      <div className="admin-form-field">
        <label htmlFor="ending-lesson">Lesson Learned *</label>

        <textarea
          id="ending-lesson"
          rows={4}
          required
          maxLength={1000}
          value={lesson}
          placeholder="What should the player learn?"
          onChange={(event) => setLesson(event.target.value)}
        />

        <span className="admin-field-counter">{lesson.length}/1000</span>
      </div>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="ending-form-actions">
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
          disabled={!isValid}
        >
          {mode === "create" ? <Plus size={17} /> : <Save size={17} />}

          {mode === "create" ? "Create Ending" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
