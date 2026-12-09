import { Flag, Plus, GitBranch } from "lucide-react";

import type { Game } from "../../../types/game";

interface EndingListProps {
  game: Game;

  selectedEndingId: string | null;

  onSelect: (endingId: string) => void;

  onCreate: () => void;
}

export default function EndingList({
  game,
  selectedEndingId,
  onSelect,
  onCreate,
}: EndingListProps) {
  return (
    <aside className="ending-list">
      <div className="ending-list-header">
        <div className="ending-section-heading">
          <Flag size={19} />

          <h3>Endings ({game.endings.length})</h3>
        </div>

        <button
          type="button"
          className="admin-button admin-button-primary"
          onClick={onCreate}
        >
          <Plus size={16} />
          Add Ending
        </button>
      </div>

      {game.endings.length === 0 && (
        <div className="ending-empty">
          <Flag size={36} />

          <strong>No endings yet</strong>

          <p>Create your first ending.</p>
        </div>
      )}

      <div className="ending-list-items">
        {game.endings.map((ending) => {
          const incomingChoices = game.scenes.reduce(
            (total, scene) =>
              total +
              scene.choices.filter((choice) => choice.nextSceneId === ending.id)
                .length,
            0,
          );

          const isSelected = selectedEndingId === ending.id;

          return (
            <button
              type="button"
              key={ending.id}
              aria-pressed={isSelected}
              className={
                "ending-list-item " + (isSelected ? "is-selected" : "")
              }
              onClick={() => onSelect(ending.id)}
            >
              <span className={`ending-rank-badge rank-${ending.rank}`}>
                {ending.rank}
              </span>

              <span className="ending-list-info">
                <strong>{ending.title}</strong>

                <span className="ending-link-count">
                  <GitBranch size={13} />
                  {incomingChoices} incoming
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
