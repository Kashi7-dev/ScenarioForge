import { useState } from "react";

import {
  Gamepad2,
  Layers,
  GitBranch,
  Flag,
  ArrowRight,
  Plus,
} from "lucide-react";

import { Link } from "react-router-dom";

import StatCard from "../components/StatCard";
import GameCard from "../components/GameCard";
import GameFormDialog from "../components/GameFormDialog";

import { useGameStore } from "../stores/useGameStore";

import type { GameFormData } from "../types/admin";

import "../styles/GameManagement.css";

export default function DashboardPage() {
  const games = useGameStore((state) => state.games);

  const createGame = useGameStore((state) => state.createGame);

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const totalScenes = games.reduce(
    (total, game) => total + game.scenes.length,
    0,
  );

  const totalChoices = games.reduce(
    (total, game) =>
      total +
      game.scenes.reduce((count, scene) => count + scene.choices.length, 0),
    0,
  );

  const totalEndings = games.reduce(
    (total, game) => total + game.endings.length,
    0,
  );

  const recentGames = games.slice(-3).reverse();

  function handleCreate(data: GameFormData) {
    createGame(data);

    setIsCreateOpen(false);
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">OVERVIEW</span>

          <h1>Dashboard</h1>

          <p>Build your next interactive experience.</p>
        </div>

        <button
          type="button"
          className="admin-button admin-button-primary"
          onClick={() => setIsCreateOpen(true)}
        >
          <Plus size={19} />
          Create Game
        </button>
      </div>

      <section className="admin-stats-grid" aria-label="Workspace statistics">
        <StatCard
          label="Total Games"
          value={games.length}
          description="Games in your workspace"
          icon={Gamepad2}
        />

        <StatCard
          label="Total Scenes"
          value={totalScenes}
          description="Interactive situations"
          icon={Layers}
        />

        <StatCard
          label="Total Choices"
          value={totalChoices}
          description="Branching decisions"
          icon={GitBranch}
        />

        <StatCard
          label="Total Endings"
          value={totalEndings}
          description="Possible outcomes"
          icon={Flag}
        />
      </section>

      <section className="admin-welcome-banner">
        <div>
          <span className="admin-eyebrow">SCENARIOFORGE STUDIO</span>

          <h2>Turn stories into experiences.</h2>

          <p>
            Design interactive scenarios, branching decisions and meaningful
            outcomes in one workspace.
          </p>

          <Link to="/admin/games" className="admin-button admin-button-primary">
            Explore your games
            <ArrowRight size={17} />
          </Link>
        </div>

        <GitBranch
          className="admin-banner-icon"
          size={160}
          aria-hidden="true"
        />
      </section>

      <section className="admin-section">
        <div className="admin-section-heading">
          <h2>Recent Games</h2>

          <Link to="/admin/games" className="admin-text-link">
            View all
            <ArrowRight size={16} />
          </Link>
        </div>

        {recentGames.length > 0 ? (
          <div className="admin-games-grid">
            {recentGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        ) : (
          <div className="admin-empty-state">
            <Gamepad2 size={48} />

            <h2>No games yet</h2>

            <p>Create your first interactive experience.</p>

            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={() => setIsCreateOpen(true)}
            >
              <Plus size={17} />
              Create Game
            </button>
          </div>
        )}
      </section>

      {isCreateOpen && (
        <GameFormDialog
          mode="create"
          onClose={() => setIsCreateOpen(false)}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}
