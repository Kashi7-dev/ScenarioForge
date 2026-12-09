import {
  Gamepad2,
  Layers,
  GitBranch,
  Flag,
  Play,
  Pencil,
  Copy,
  Trash2,
  Settings2,
} from "lucide-react";

import { Link } from "react-router-dom";

import type { Game } from "../../types/game";

import { demoGame } from "../../data/demoGame";
import ExportGameButton from "./serialization/ExportGameButton";
import PreviewLaunchButton from "../preview/components/PreviewLaunchButton";

interface GameCardProps {
  game: Game;

  onEdit?: (game: Game) => void;

  onDuplicate?: (game: Game) => void;

  onDelete?: (game: Game) => void;
}

export default function GameCard({
  game,
  onEdit,
  onDuplicate,
  onDelete,
}: GameCardProps) {
  const startScene = game.scenes.find(
    (scene) => scene.id === game.startSceneId,
  );

  const cover =
    startScene?.media?.type === "image" ? startScene.media.url : undefined;

  const totalChoices = game.scenes.reduce(
    (total, scene) => total + scene.choices.length,
    0,
  );

  const isDemoGame = game.id === demoGame.id;

  const isEmpty = game.scenes.length === 0;

  return (
    <article className="admin-game-card">
      <div className="admin-game-cover">
        {cover ? (
          <img src={cover} alt={game.title} loading="lazy" />
        ) : (
          <Gamepad2 size={52} />
        )}

        <span
          className={`admin-game-status ${
            isDemoGame ? "" : "admin-game-status-draft"
          }`}
        >
          {isDemoGame ? "Demo Game" : "Draft"}
        </span>
      </div>

      <div className="admin-game-body">
        <h3>{game.title}</h3>

        <p>{game.description || "No description provided."}</p>

        <div className="admin-game-metadata">
          <span>
            <Layers size={15} />
            {game.scenes.length} Scenes
          </span>

          <span>
            <GitBranch size={15} />
            {totalChoices} Choices
          </span>

          <span>
            <Flag size={15} />
            {game.endings.length} Endings
          </span>
        </div>

        {isEmpty && (
          <div className="admin-game-draft-note">
            Add scenes to start building your game.
          </div>
        )}

        <div className="admin-game-actions">
          <Link
            to={`/admin/games/${game.id}`}
            className="admin-button admin-button-primary"
          >
            <Settings2 size={16} />
            Edit Content
          </Link>
          {isDemoGame ? (
            <Link
              to="/play"
              className="admin-button admin-button-secondary"
              title="Play the original demo"
            >
              <Play size={16} />
              Preview
            </Link>
          ) : (
            <button
              type="button"
              className="admin-button admin-button-secondary"
              disabled
              title="Game preview is available in Phase 8.10"
            >
              <Play size={16} />
              Preview
            </button>
          )}
          <ExportGameButton game={game} />
          {onEdit && (
            <button
              type="button"
              className="admin-icon-button"
              title="Edit game"
              aria-label={`Edit ${game.title}`}
              onClick={() => onEdit(game)}
            >
              <Pencil size={17} />
            </button>
          )}

          {onDuplicate && (
            <button
              type="button"
              className="admin-icon-button"
              title="Duplicate game"
              aria-label={`Duplicate ${game.title}`}
              onClick={() => onDuplicate(game)}
            >
              <Copy size={17} />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              className="admin-icon-button admin-icon-button-danger"
              title="Delete game"
              aria-label={`Delete ${game.title}`}
              onClick={() => onDelete(game)}
            >
              <Trash2 size={17} />
            </button>
          )}
          <PreviewLaunchButton
            gameId={game.id}
            mode="draft"
            autoStart={true}
            compact={true}
            returnTo="games"
            disabled={
              !game.scenes.some((scene) => scene.id === game.startSceneId)
            }
          />
        </div>
      </div>
    </article>
  );
}
