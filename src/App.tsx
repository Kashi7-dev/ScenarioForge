import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PromotionalStudioPage from "./admin/pages/PromotionalStudioPage";
import { demoGame } from "./data/demoGame";

import GamePlayer from "./components/GamePlayer";
import PublishedGamePage from "./components/PublishedGamePage";

import AdminLayout from "./admin/layouts/AdminLayout";
import DashboardPage from "./admin/pages/DashboardPage";
import GamesPage from "./admin/pages/GamesPage";
import GameEditorPage from "./admin/pages/GameEditorPage";
import MediaPage from "./admin/pages/MediaPage";
import SettingsPage from "./admin/pages/SettingsPage";
import PreviewPage from "./admin/pages/PreviewPage";

import AdminLoginPage from "./auth/AdminLoginPage";
import { AuthProvider } from "./auth/AuthProvider";
import ProtectedRoute from "./auth/ProtectedRoute";

import "./App.css";
import "./styles/Responsive.css";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* ROOT */}
          <Route path="/" element={<Navigate to="/play" replace />} />

          {/* PUBLIC LOGIN */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* PUBLIC DEMO PLAYER */}
          <Route path="/play" element={<GamePlayer game={demoGame} />} />

          {/* PUBLIC PUBLISHED GAME */}
          <Route path="/play/:slug" element={<PublishedGamePage />} />

          {/* PROTECTED ADMIN */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />

              <Route path="games" element={<GamesPage />} />

              <Route path="games/:gameId" element={<GameEditorPage />} />

              <Route path="games/:gameId/preview" element={<PreviewPage />} />

              <Route path="media" element={<MediaPage />} />
              <Route
                path="promotional-studio"
                element={<PromotionalStudioPage />}
              />

              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* FALLBACK */}
          <Route path="*" element={<Navigate to="/play" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
