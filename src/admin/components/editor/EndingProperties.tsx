import { useState } from "react";

import {
  Flag,
  Copy,
  Trash2,
  Pencil,
  BookOpen,
  GitBranch,
  Plus,
} from "lucide-react";

import type { Game } from "../../../types/game";

import type { EndingFormData } from "../../types/admin";

import { useGameStore } from "../../stores/useGameStore";

import EndingList from "./EndingList";
import EndingForm from "./EndingForm";
import ConfirmDialog from "../ConfirmDialog";
import MediaAssignment from "../media/MediaAssignment";

import "../../styles/EndingEditor.css";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface EndingPropertiesProps {
  game: Game;
  initialEndingId?: string;
}

// ==========================================
// EDITOR STATE
// ==========================================

type EditorState =
  | {
      mode: "view";
    }
  | {
      mode: "create";
    }
  | {
      mode: "edit";
      endingId: string;
    };

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function EndingProperties({
  game,
  initialEndingId,
}: EndingPropertiesProps) {
  // ========================================
  // ZUSTAND STORE ACTIONS
  // ========================================

  const createEnding = useGameStore((state) => state.createEnding);

  const updateEnding = useGameStore((state) => state.updateEnding);

  const deleteEnding = useGameStore((state) => state.deleteEnding);

  const duplicateEnding = useGameStore((state) => state.duplicateEnding);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [selectedEndingId, setSelectedEndingId] = useState<string | null>(
    () => {
      const requestedEnding = game.endings.find(
        (ending) => ending.id === initialEndingId,
      );

      return requestedEnding?.id ?? game.endings[0]?.id ?? null;
    },
  );

  const [editor, setEditor] = useState<EditorState>({
    mode: "view",
  });

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [error, setError] = useState("");

  // ========================================
  // SELECTED ENDING
  // ========================================

  const selectedEnding =
    game.endings.find((ending) => ending.id === selectedEndingId) ??
    game.endings[0];

  const editingEnding =
    editor.mode === "edit"
      ? game.endings.find((ending) => ending.id === editor.endingId)
      : undefined;

  // ========================================
  // INCOMING CONNECTIONS
  // ========================================

  const incomingConnections = selectedEnding
    ? game.scenes.flatMap((scene) =>
        scene.choices
          .filter((choice) => choice.nextSceneId === selectedEnding.id)
          .map((choice) => ({
            sceneId: scene.id,
            sceneTitle: scene.title,
            choiceId: choice.id,
            choiceText: choice.text,
          })),
      )
    : [];

  // ========================================
  // SELECT ENDING
  // ========================================

  function handleSelect(endingId: string) {
    setSelectedEndingId(endingId);

    setEditor({
      mode: "view",
    });

    setError("");
    setShowDeleteDialog(false);
  }

  // ========================================
  // CREATE ENDING
  // ========================================

  function handleCreate() {
    setEditor({
      mode: "create",
    });

    setError("");
    setShowDeleteDialog(false);
  }

  // ========================================
  // EDIT ENDING
  // ========================================

  function handleEdit() {
    if (!selectedEnding) return;

    setEditor({
      mode: "edit",
      endingId: selectedEnding.id,
    });

    setError("");
  }

  // ========================================
  // SAVE ENDING
  // ========================================

  function handleSave(data: EndingFormData) {
    setError("");

    try {
      if (editor.mode === "create") {
        const newEndingId = createEnding(game.id, data);

        setSelectedEndingId(newEndingId);
      } else if (editor.mode === "edit") {
        updateEnding(game.id, editor.endingId, data);

        setSelectedEndingId(editor.endingId);
      }

      setEditor({
        mode: "view",
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save ending.",
      );
    }
  }

  // ========================================
  // CANCEL FORM
  // ========================================

  function handleCancel() {
    setEditor({
      mode: "view",
    });

    setError("");
  }

  // ========================================
  // DUPLICATE ENDING
  // ========================================

  function handleDuplicate() {
    if (!selectedEnding) return;

    setError("");

    try {
      const newEndingId = duplicateEnding(game.id, selectedEnding.id);

      setSelectedEndingId(newEndingId);

      setEditor({
        mode: "view",
      });
    } catch (duplicateError) {
      setError(
        duplicateError instanceof Error
          ? duplicateError.message
          : "Unable to duplicate ending.",
      );
    }
  }

  // ========================================
  // DELETE ENDING
  // ========================================

  function handleDelete() {
    if (!selectedEnding) {
      setShowDeleteDialog(false);
      return;
    }

    setError("");

    try {
      const remainingEndings = game.endings.filter(
        (ending) => ending.id !== selectedEnding.id,
      );

      deleteEnding(game.id, selectedEnding.id);

      setSelectedEndingId(remainingEndings[0]?.id ?? null);

      setEditor({
        mode: "view",
      });
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete ending.",
      );
    } finally {
      setShowDeleteDialog(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="ending-workspace">
      {/* ENDING LIST */}

      <EndingList
        game={game}
        selectedEndingId={
          editor.mode === "create" ? null : (selectedEnding?.id ?? null)
        }
        onSelect={handleSelect}
        onCreate={handleCreate}
      />

      {/* ENDING PROPERTIES */}

      <main className="ending-properties">
        {error && (
          <p className="admin-form-error" role="alert">
            {error}
          </p>
        )}

        {/* CREATE ENDING FORM */}

        {editor.mode === "create" && (
          <EndingForm
            key="create-ending"
            mode="create"
            onSave={handleSave}
            onCancel={handleCancel}
          />
        )}

        {/* EDIT ENDING FORM */}

        {editor.mode === "edit" && editingEnding && (
          <EndingForm
            key={editingEnding.id}
            mode="edit"
            ending={editingEnding}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        )}

        {editor.mode === "edit" && !editingEnding && (
          <div className="admin-empty-state">
            <Flag size={42} />

            <h2>Ending not found</h2>

            <p>This ending is no longer available.</p>

            <button
              type="button"
              className="admin-button admin-button-secondary"
              onClick={handleCancel}
            >
              Back
            </button>
          </div>
        )}

        {/* EMPTY STATE */}

        {editor.mode === "view" && !selectedEnding && (
          <div className="admin-empty-state">
            <Flag size={52} />

            <h2>Create your first ending</h2>

            <p>
              Endings represent the final outcomes of your interactive game.
            </p>

            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={handleCreate}
            >
              <Plus size={18} />
              Create Ending
            </button>
          </div>
        )}

        {/* ENDING DETAIL VIEW */}

        {editor.mode === "view" && selectedEnding && (
          <>
            {/* ENDING HEADER */}

            <section className="ending-property-card">
              <div className="ending-detail-header">
                <div
                  className={`ending-rank ending-rank-${selectedEnding.rank.toLowerCase()}`}
                >
                  {selectedEnding.rank}
                </div>

                <div className="ending-detail-info">
                  <span className="admin-eyebrow">ENDING NODE</span>

                  <h2>{selectedEnding.title}</h2>

                  <p>{selectedEnding.id}</p>
                </div>

                <div className="ending-detail-actions">
                  <button
                    type="button"
                    className="admin-icon-button"
                    title="Edit ending"
                    aria-label="Edit ending"
                    onClick={handleEdit}
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    className="admin-icon-button"
                    title="Duplicate ending"
                    aria-label="Duplicate ending"
                    onClick={handleDuplicate}
                  >
                    <Copy size={18} />
                  </button>

                  <button
                    type="button"
                    className="admin-icon-button admin-icon-button-danger"
                    title="Delete ending"
                    aria-label="Delete ending"
                    onClick={() => setShowDeleteDialog(true)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </section>

            {/* ENDING DESCRIPTION */}

            <section className="ending-property-card">
              <div className="ending-property-heading">
                <Flag size={20} />

                <h3>Description</h3>
              </div>

              <p className="ending-description">
                {selectedEnding.description || "No description provided."}
              </p>
            </section>

            {/* LESSON */}

            <section className="ending-property-card">
              <div className="ending-property-heading">
                <BookOpen size={20} />

                <h3>Lesson</h3>
              </div>

              <p className="ending-lesson">
                {selectedEnding.lesson || "No lesson provided."}
              </p>
            </section>

            {/* INCOMING CONNECTIONS */}

            <section className="ending-property-card">
              <div className="ending-property-heading">
                <GitBranch size={20} />

                <h3>Incoming Connections</h3>
              </div>

              <p>{incomingConnections.length} choice(s) lead to this ending.</p>

              {incomingConnections.length === 0 ? (
                <div className="ending-connection-warning">
                  <p>
                    No choices currently lead to this ending. Players cannot
                    reach it through the current game choices.
                  </p>
                </div>
              ) : (
                <div className="ending-connections-list">
                  {incomingConnections.map((connection) => (
                    <div
                      key={`${connection.sceneId}-${connection.choiceId}`}
                      className="ending-connection-item"
                    >
                      <GitBranch size={18} />

                      <div>
                        <strong>{connection.sceneTitle}</strong>

                        <p>{connection.choiceText}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ENDING MEDIA ASSIGNMENT */}

            <MediaAssignment
              key={`media-${selectedEnding.id}`}
              gameId={game.id}
              nodeId={selectedEnding.id}
              nodeType="ending"
              media={selectedEnding.media}
            />
          </>
        )}
      </main>

      {/* DELETE CONFIRMATION DIALOG */}

      {showDeleteDialog && selectedEnding && (
        <ConfirmDialog
          title="Delete Ending?"
          message={`Delete "${selectedEnding.title}"? ${incomingConnections.length} connected choice(s) will also be deleted. This action cannot be undone.`}
          confirmLabel="Delete Ending"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteDialog(false)}
        />
      )}
    </div>
  );
}
