import type { GameStats, StatDefinition } from "../types/game";

interface StatsDisplayProps {
  definitions: StatDefinition[];
  stats: GameStats;
}

export default function StatsDisplay({
  definitions,
  stats,
}: StatsDisplayProps) {
  return (
    <div className="stats-container">
      {definitions.map((stat) => {
        const value = stats[stat.id] ?? stat.initialValue;

        const range = stat.max - stat.min;

        const percentage = range > 0 ? ((value - stat.min) / range) * 100 : 0;

        return (
          <div className="stat-card" key={stat.id}>
            <div className="stat-header">
              <span>{stat.name}</span>
              <strong>
                {value}/{stat.max}
              </strong>
            </div>

            <div className="stat-track">
              <div
                className="stat-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, percentage))}%`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
