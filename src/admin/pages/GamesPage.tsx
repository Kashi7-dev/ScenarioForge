import { useState } from "react";

import { Plus, Search, Gamepad2 } from "lucide-react";

import GameCard from "../components/GameCard";
import GameFormDialog from "../components/GameFormDialog";
import ConfirmDialog from "../components/ConfirmDialog";

import ImportGameButton from "../components/serialization/ImportGameButton";

import { useGameStore } from "../stores/useGameStore";

import type { Game } from "../../types/game";
import type { GameFormData } from "../types/admin";

import "../styles/GameManagement.css";

type ActiveDialog =
  | { type: "create" }
  | { type: "edit"; game: Game }
  | { type: "delete"; game: Game }
  | null;

export default function GamesPage() {
  const games = useGameStore((state) => state.games);

  const createGame = useGameStore((state) => state.createGame);

  const updateGame = useGameStore((state) => state.updateGame);

  const deleteGame = useGameStore((state) => state.deleteGame);

  const duplicateGame = useGameStore((state) => state.duplicateGame);

  const [search, setSearch] = useState("");

  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredGames = games.filter(
    (game) =>
      game.title.toLowerCase().includes(normalizedSearch) ||
      game.description.toLowerCase().includes(normalizedSearch),
  );

  // ==========================================
  // DIALOG MANAGEMENT
  // ==========================================

  function closeDialog() {
    setActiveDialog(null);
  }

  // ==========================================
  // GAME CRUD HANDLERS
  // ==========================================

  function handleCreate(data: GameFormData) {
    createGame(data);

    setSearch("");

    closeDialog();
  }

  function handleUpdate(data: GameFormData) {
    if (activeDialog?.type !== "edit") {
      return;
    }

    updateGame(activeDialog.game.id, data);

    closeDialog();
  }

  function handleDuplicate(game: Game) {
    duplicateGame(game.id);

    setSearch("");
  }

  function handleDelete() {
    if (activeDialog?.type !== "delete") {
      return;
    }

    deleteGame(activeDialog.game.id);

    closeDialog();
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="admin-page">
      {/* PAGE HEADING */}

      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">GAME MANAGEMENT</span>

          <h1>My Games</h1>

          <p>Create and manage interactive games.</p>
        </div>

        {/* PAGE ACTIONS */}

        <div className="sf-page-actions">
          <ImportGameButton />

          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={() =>
              setActiveDialog({
                type: "create",
              })
            }
          >
            <Plus size={19} />
            Create Game
          </button>
        </div>
      </div>

      {/* SEARCH TOOLBAR */}

      <div className="admin-games-toolbar">
        <div className="admin-search">
          <Search size={19} />

          <input
            type="search"
            aria-label="Search games"
            placeholder="Search games..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <span className="admin-muted" aria-live="polite">
          {filteredGames.length} of {games.length} games
        </span>
      </div>

      {/* GAME GRID */}

      {filteredGames.length > 0 ? (
        <div className="admin-games-grid">
          {filteredGames.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onEdit={(selectedGame) =>
                setActiveDialog({
                  type: "edit",
                  game: selectedGame,
                })
              }
              onDuplicate={handleDuplicate}
              onDelete={(selectedGame) =>
                setActiveDialog({
                  type: "delete",
                  game: selectedGame,
                })
              }
            />
          ))}
        </div>
      ) : (
        /* EMPTY STATE */

        <div className="admin-empty-state">
          <Gamepad2 size={48} />

          <h2>{games.length === 0 ? "No games yet" : "No games found"}</h2>

          <p>
            {games.length === 0
              ? "Create your first interactive game."
              : "Try searching with a different keyword."}
          </p>

          {games.length === 0 ? (
            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={() =>
                setActiveDialog({
                  type: "create",
                })
              }
            >
              <Plus size={17} />
              Create Game
            </button>
          ) : (
            <button
              type="button"
              className="admin-button admin-button-secondary"
              onClick={() => setSearch("")}
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* CREATE GAME DIALOG */}

      {activeDialog?.type === "create" && (
        <GameFormDialog
          key="create"
          mode="create"
          onClose={closeDialog}
          onSubmit={handleCreate}
        />
      )}

      {/* EDIT GAME DIALOG */}

      {activeDialog?.type === "edit" && (
        <GameFormDialog
          key={`edit-${activeDialog.game.id}`}
          mode="edit"
          initialData={{
            title: activeDialog.game.title,
            description: activeDialog.game.description,
          }}
          onClose={closeDialog}
          onSubmit={handleUpdate}
        />
      )}

      {/* DELETE GAME CONFIRMATION */}

      {activeDialog?.type === "delete" && (
        <ConfirmDialog
          title="Delete Game?"
          message={
            `Are you sure you want to delete ` +
            `"${activeDialog.game.title}"? ` +
            `This will remove all scenes, choices ` +
            `and endings from the current workspace.`
          }
          onConfirm={handleDelete}
          onCancel={closeDialog}
        />
      )}
    </div>
  );
}
