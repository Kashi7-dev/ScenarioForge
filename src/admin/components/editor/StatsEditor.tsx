import { useState } from "react";

import { BarChart3, Plus } from "lucide-react";

import type { Game } from "../../../types/game";

import type { StatFormData } from "../../types/admin";

import { useGameStore } from "../../stores/useGameStore";

import StatCard from "./StatCard";

import StatForm from "./StatForm";

import ConfirmDialog from "../ConfirmDialog";

import "../../styles/StatsEditor.css";

interface StatsEditorProps {
  game: Game;
}

type EditorState =
  | { mode: "closed" }
  | { mode: "create" }
  | {
      mode: "edit";
      statId: string;
    };

export default function StatsEditor({ game }: StatsEditorProps) {
  const createStat = useGameStore((state) => state.createStat);

  const updateStat = useGameStore((state) => state.updateStat);

  const deleteStat = useGameStore((state) => state.deleteStat);

  const duplicateStat = useGameStore((state) => state.duplicateStat);

  const [editor, setEditor] = useState<EditorState>({
    mode: "closed",
  });

  const [deleteStatId, setDeleteStatId] = useState<string | null>(null);

  const [error, setError] = useState("");

  const isEditing = editor.mode !== "closed";

  const editingStat =
    editor.mode === "edit"
      ? game.stats.find((stat) => stat.id === editor.statId)
      : undefined;

  const statToDelete = game.stats.find((stat) => stat.id === deleteStatId);

  const existingIds = game.stats.map((stat) => stat.id);

  function getUsageCount(statId: string): number {
    return game.scenes.reduce(
      (total, scene) =>
        total +
        scene.choices.filter((choice) =>
          Object.prototype.hasOwnProperty.call(choice.effects, statId),
        ).length,
      0,
    );
  }

  function closeEditor() {
    setEditor({
      mode: "closed",
    });
  }

  function handleSave(data: StatFormData) {
    if (editor.mode === "create") {
      createStat(game.id, data);
    }

    if (editor.mode === "edit") {
      updateStat(game.id, editor.statId, data);
    }

    setError("");

    closeEditor();
  }

  function handleDuplicate(statId: string) {
    try {
      duplicateStat(game.id, statId);

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to duplicate stat.",
      );
    }
  }

  function handleDelete() {
    if (!statToDelete) {
      return;
    }

    try {
      deleteStat(game.id, statToDelete.id);

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to delete stat.",
      );
    } finally {
      setDeleteStatId(null);
    }
  }

  return (
    <section className="stats-editor">
      <header className="stats-editor-header">
        <div>
          <span className="admin-eyebrow">GAME ATTRIBUTES</span>

          <h2>Stats Management</h2>

          <p>Define the attributes that change based on player decisions.</p>
        </div>

        <button
          type="button"
          className="admin-button admin-button-primary"
          disabled={isEditing}
          onClick={() => {
            setError("");

            setEditor({
              mode: "create",
            });
          }}
        >
          <Plus size={18} />
          Add Stat
        </button>
      </header>

      <div className="stats-editor-summary">
        <BarChart3 size={20} />

        <span>{game.stats.length} configured stat(s)</span>
      </div>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      {editor.mode === "create" && (
        <StatForm
          key="create-stat"
          mode="create"
          existingIds={existingIds}
          onSave={handleSave}
          onCancel={closeEditor}
        />
      )}

      {editor.mode === "edit" && editingStat && (
        <StatForm
          key={editingStat.id}
          mode="edit"
          stat={editingStat}
          existingIds={existingIds}
          onSave={handleSave}
          onCancel={closeEditor}
        />
      )}

      {editor.mode === "edit" && !editingStat && (
        <div className="admin-form-error">
          This stat no longer exists.
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={closeEditor}
          >
            Close Editor
          </button>
        </div>
      )}

      {game.stats.length === 0 && !isEditing && (
        <div className="stats-empty">
          <BarChart3 size={52} />

          <h2>No stats configured</h2>

          <p>
            Create attributes to track the consequences of player decisions.
          </p>

          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={() =>
              setEditor({
                mode: "create",
              })
            }
          >
            <Plus size={17} />
            Create First Stat
          </button>
        </div>
      )}

      <div className="stats-editor-grid">
        {game.stats.map((stat) => (
          <StatCard
            key={stat.id}
            stat={stat}
            usageCount={getUsageCount(stat.id)}
            disabled={isEditing}
            onEdit={() => {
              setError("");

              setEditor({
                mode: "edit",
                statId: stat.id,
              });
            }}
            onDuplicate={() => handleDuplicate(stat.id)}
            onDelete={() => setDeleteStatId(stat.id)}
          />
        ))}
      </div>

      {statToDelete && (
        <ConfirmDialog
          title="Delete Stat?"
          confirmLabel="Delete Stat"
          message={
            `Delete "${statToDelete.name}"? ` +
            `Its effects will be removed from ` +
            `${getUsageCount(statToDelete.id)} choice(s). ` +
            `The choices themselves will not be deleted.`
          }
          onConfirm={handleDelete}
          onCancel={() => setDeleteStatId(null)}
        />
      )}
    </section>
  );
}
