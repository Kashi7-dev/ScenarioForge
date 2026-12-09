import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GameEditorPage from "./admin/pages/GameEditorPage";
import GamePlayer from "./components/GamePlayer";

import { demoGame } from "./data/demoGame";

import AdminLayout from "./admin/layouts/AdminLayout";

import DashboardPage from "./admin/pages/DashboardPage";
import GamesPage from "./admin/pages/GamesPage";
import MediaPage from "./admin/pages/MediaPage";
import SettingsPage from "./admin/pages/SettingsPage";

import "./App.css";
import "./styles/Responsive.css";
import PreviewPage from "./admin/pages/PreviewPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* DEFAULT ROUTE */}

        <Route path="/" element={<Navigate to="/play" replace />} />

        {/* GAME PLAYER */}

        <Route path="/play" element={<GamePlayer game={demoGame} />} />

        {/* ADMIN STUDIO */}

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="games/:gameId/preview" element={<PreviewPage />} />

          <Route path="games" element={<GamesPage />} />
          <Route path="games/:gameId" element={<GameEditorPage />} />

          <Route path="media" element={<MediaPage />} />

          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* FALLBACK ROUTE */}

        <Route path="*" element={<Navigate to="/play" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
