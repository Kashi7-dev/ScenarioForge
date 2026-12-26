import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { demoGame } from "./data/demoGame";

import ErrorBoundary from "./components/ErrorBoundary";
import GamePlayer from "./components/GamePlayer";
import PublishedGamePage from "./components/PublishedGamePage";

import { AuthProvider } from "./auth/AuthProvider";
import ProtectedRoute from "./auth/ProtectedRoute";

import "./App.css";
import "./styles/Responsive.css";

const AdminLoginPage = lazy(() => import("./auth/AdminLoginPage"));
const AdminLayout = lazy(() => import("./admin/layouts/AdminLayout"));
const DashboardPage = lazy(() => import("./admin/pages/DashboardPage"));
const GamesPage = lazy(() => import("./admin/pages/GamesPage"));
const GameEditorPage = lazy(() => import("./admin/pages/GameEditorPage"));
const PreviewPage = lazy(() => import("./admin/pages/PreviewPage"));
const MediaPage = lazy(() => import("./admin/pages/MediaPage"));
const PromotionalStudioPage = lazy(
  () => import("./admin/pages/PromotionalStudioPage"),
);
const SettingsPage = lazy(() => import("./admin/pages/SettingsPage"));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#0f172a",
        color: "#e2e8f0",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      Loading ScenarioForge...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<RouteLoadingFallback />}>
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

                  <Route
                    path="games/:gameId/preview"
                    element={<PreviewPage />}
                  />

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
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
