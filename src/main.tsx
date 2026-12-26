import { StrictMode } from "react";

import { createRoot } from "react-dom/client";

import "./index.css";

import App from "./App.tsx";

import { PersistenceGate } from "./persistence";
import { testSupabaseConnection } from "./lib/testSupabase";

if (import.meta.env.DEV) {
  void testSupabaseConnection();
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistenceGate>
      <App />
    </PersistenceGate>
  </StrictMode>,
);
