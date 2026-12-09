import type { GameEnding, GameStats, StatDefinition } from "../types/game";

import MediaPlayer from "./MediaPlayer";

import "../styles/ResultScreen.css";

interface ResultScreenProps {
  ending: GameEnding;
  stats: GameStats;
  definitions: StatDefinition[];
  onRestart: () => void;
}

const rankLabels: Record<string, string> = {
  S: "Xuất sắc",
  A: "Tốt",
  B: "Khá",
  C: "Trung bình",
  D: "Cần cải thiện",
};

export default function ResultScreen({
  ending,
  stats,
  definitions,
  onRestart,
}: ResultScreenProps) {
  const rank = ending.rank.toUpperCase();

  return (
    <section className="result-stage" data-rank={rank}>
      {/* Background media */}
      <div className="result-background">
        <MediaPlayer
          key={ending.id}
          media={ending.media}
          alt={ending.title}
          autoPlay={true}
          muted={true}
          loop={true}
          controls={false}
        />
      </div>

      {/* Dark overlay */}
      <div className="result-shade" />

      {/* Ending content */}
      <div className="result-content">
        <span className="result-eyebrow">STORY COMPLETED · {ending.id}</span>

        {/* Rank and title */}
        <div className="result-heading">
          <div className="result-rank">
            <span>RANK</span>
            <strong>{rank}</strong>
          </div>

          <div className="result-heading-text">
            <span className="result-rank-label">
              {rankLabels[rank] ?? "Hoàn thành"}
            </span>

            <h2>{ending.title}</h2>

            <p>{ending.description}</p>
          </div>
        </div>

        {/* Final stats */}
        <div className="result-stats">
          {definitions.map((stat) => {
            const value = stats[stat.id] ?? stat.initialValue;

            const difference = value - stat.initialValue;

            const range = stat.max - stat.min;

            const percent =
              range > 0
                ? Math.max(0, Math.min(100, ((value - stat.min) / range) * 100))
                : 0;

            return (
              <div className="result-stat" key={stat.id} data-stat={stat.id}>
                <span className="result-stat-name">{stat.name}</span>

                <div className="result-stat-values">
                  <strong>{value}</strong>

                  <span className="result-stat-difference">
                    {difference > 0 ? "+" : ""}
                    {difference}
                  </span>
                </div>

                <div
                  className="result-stat-track"
                  role="progressbar"
                  aria-label={stat.name}
                  aria-valuemin={stat.min}
                  aria-valuemax={stat.max}
                  aria-valuenow={value}
                >
                  <div
                    className="result-stat-fill"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Lesson */}
        <div className="result-lesson">
          <h3>Bài học rút ra</h3>
          <p>{ending.lesson}</p>
        </div>

        {/* Restart button */}
        <button type="button" className="result-restart" onClick={onRestart}>
          ↻ Chơi lại câu chuyện
        </button>
      </div>
    </section>
  );
}
