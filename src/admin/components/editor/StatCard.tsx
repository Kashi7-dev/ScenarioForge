import { Pencil, Copy, Trash2, GitBranch } from "lucide-react";

import type { StatDefinition } from "../../../types/game";

interface StatCardProps {
  stat: StatDefinition;

  usageCount: number;

  disabled?: boolean;

  onEdit: () => void;

  onDuplicate: () => void;

  onDelete: () => void;
}

export default function StatCard({
  stat,
  usageCount,
  disabled = false,
  onEdit,
  onDuplicate,
  onDelete,
}: StatCardProps) {
  const range = stat.max - stat.min;

  const percentage =
    range > 0 && Number.isFinite(range)
      ? Math.min(
          100,
          Math.max(0, ((stat.initialValue - stat.min) / range) * 100),
        )
      : 0;

  return (
    <article className="stat-card">
      <div className="stat-card-header">
        <div className="stat-card-title">
          <h3>{stat.name}</h3>

          <span>ID: {stat.id}</span>
        </div>

        <div className="stat-card-actions">
          <button
            type="button"
            className="admin-icon-button"
            title="Edit stat"
            aria-label={`Edit ${stat.name}`}
            disabled={disabled}
            onClick={onEdit}
          >
            <Pencil size={17} />
          </button>

          <button
            type="button"
            className="admin-icon-button"
            title="Duplicate stat"
            aria-label={`Duplicate ${stat.name}`}
            disabled={disabled}
            onClick={onDuplicate}
          >
            <Copy size={17} />
          </button>

          <button
            type="button"
            className="admin-icon-button admin-icon-button-danger"
            title="Delete stat"
            aria-label={`Delete ${stat.name}`}
            disabled={disabled}
            onClick={onDelete}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="stat-preview-header">
        <span>Initial Value</span>

        <strong>{stat.initialValue}</strong>
      </div>

      <div
        className="stat-progress-track"
        role="progressbar"
        aria-label={`${stat.name} initial value`}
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
        <span>Min: {stat.min}</span>

        <span>Max: {stat.max}</span>
      </div>

      <div className="stat-card-footer">
        <GitBranch size={15} />

        <span>Used by {usageCount} choice(s)</span>
      </div>
    </article>
  );
}
