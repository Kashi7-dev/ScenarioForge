import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GameEditorPage from "./admin/pages/GameEditorPage";
import GamePlayer from "./components/GamePlayer";

import { demoGame } from "./data/demoGame";

import AdminLayout from "./admin/layouts/AdminLayout";

import DashboardPage from "./admin/pages/DashboardPage";
import GamesPage from "./admin/pages/GamesPage";
import MediaPage from "./admin/pages/MediaPage";
import SettingsPage from "./admin/pages/SettingsPage";
import AdminLoginPage from "./auth/AdminLoginPage";
import "./App.css";
import "./styles/Responsive.css";
import PreviewPage from "./admin/pages/PreviewPage";
import { AuthProvider } from "./auth/AuthProvider";
import ProtectedRoute from "./auth/ProtectedRoute";
import PublishedGamePage from "./components/PublishedGamePage";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/play" replace />} />

          {/* PUBLIC GAME PLAYER */}
          <Route path="/play" element={<GamePlayer game={demoGame} />} />
          {/* PUBLIC LOGIN PAGE */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* PROTECTED ADMIN AREA */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              {/* Giữ nguyên các route con hiện tại */}
            </Route>
          </Route>

          {/* PROTECTED ADMIN AREA */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />

              <Route path="games/:gameId/preview" element={<PreviewPage />} />

              <Route path="games" element={<GamesPage />} />

              <Route path="games/:gameId" element={<GameEditorPage />} />

              <Route path="media" element={<MediaPage />} />

              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/play" replace />} />
          {/* DEMO GAME */}
          <Route path="/play" element={<GamePlayer game={demoGame} />} />

          {/* PUBLIC PUBLISHED GAME */}
          <Route path="/play/:slug" element={<PublishedGamePage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
