import { StrictMode } from "react";

import { createRoot } from "react-dom/client";

import "./index.css";

import App from "./App.tsx";

import { PersistenceGate } from "./persistence";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistenceGate>
      <App />
    </PersistenceGate>
  </StrictMode>,
);
