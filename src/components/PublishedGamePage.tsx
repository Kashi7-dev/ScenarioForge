import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import type { Game } from "../types/game";
import GamePlayer from "./GamePlayer";

import { publishedGameRepository } from "../cloud/repositories/publishedGameRepository";

export default function PublishedGamePage() {
  const { slug } = useParams<{ slug: string }>();

  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadGame() {
      if (!slug) {
        setError("Game link is invalid.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setGame(null);

      try {
        const result = await publishedGameRepository.getPublishedBySlug(slug);

        if (!active) return;

        if (!result) {
          setError("This game does not exist or is no longer published.");
          return;
        }

        setGame(result.snapshot);
      } catch (err) {
        if (!active) return;

        console.error("Unable to load published game:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load this game. Please try again.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadGame();

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main style={styles.center}>
        <div style={styles.loadingIndicator} />
        <h2>Loading your experience...</h2>
        <p>Please wait while ScenarioForge prepares the game.</p>
      </main>
    );
  }

  if (error || !game) {
    return (
      <main style={styles.center}>
        <div style={styles.errorIcon}>!</div>

        <h1>Game unavailable</h1>

        <p>{error || "The requested game could not be found."}</p>

        <Link to="/play" style={styles.link}>
          Return to ScenarioForge
        </Link>
      </main>
    );
  }

  return <GamePlayer key={slug} game={game} />;
}

const styles: Record<string, React.CSSProperties> = {
  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    textAlign: "center",
    fontFamily: "Arial, sans-serif",
    background: "#0f172a",
    color: "#ffffff",
  },
  loadingIndicator: {
    width: 38,
    height: 38,
    border: "4px solid #334155",
    borderTopColor: "#3b82f6",
    borderRadius: "50%",
    animation: "scenarioforge-spin 0.8s linear infinite",
  },
  errorIcon: {
    width: 48,
    height: 48,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: "#7f1d1d",
    color: "#ffffff",
    fontSize: 28,
    fontWeight: 700,
  },
  link: {
    marginTop: 16,
    padding: "12px 20px",
    borderRadius: 8,
    background: "#2563eb",
    color: "#ffffff",
    textDecoration: "none",
  },
};
