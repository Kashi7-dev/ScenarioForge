import { useEffect } from "react";

import type { ReactNode } from "react";

import { Database, LoaderCircle, AlertTriangle, RefreshCw } from "lucide-react";

import { gamePersistenceService } from "../services/gamePersistenceService";

import { usePersistenceStore } from "../stores/usePersistenceStore";

import "../styles/Persistence.css";

interface PersistenceGateProps {
  children: ReactNode;
}

export default function PersistenceGate({ children }: PersistenceGateProps) {
  const hydrationStatus = usePersistenceStore((state) => state.hydrationStatus);

  const hydrationError = usePersistenceStore((state) => state.hydrationError);

  useEffect(() => {
    void gamePersistenceService.initialize().catch(() => undefined);
  }, []);

  function handleRetry() {
    void gamePersistenceService.initialize().catch(() => undefined);
  }

  if (hydrationStatus === "ready") {
    return <>{children}</>;
  }

  if (hydrationStatus === "error") {
    return (
      <main className="sf-persistence-screen">
        <section className="sf-persistence-card" role="alert">
          <div className="sf-persistence-error-icon">
            <AlertTriangle size={36} />
          </div>

          <h1>Unable to load workspace</h1>

          <p>ScenarioForge could not restore your saved workspace.</p>

          <div className="sf-persistence-error">
            {hydrationError ?? "Unknown storage error."}
          </div>

          <p>
            Your saved data has not been intentionally cleared. Please retry
            loading the workspace.
          </p>

          <button
            type="button"
            className="sf-persistence-retry"
            onClick={handleRetry}
          >
            <RefreshCw size={18} />
            Retry Loading
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="sf-persistence-screen">
      <section
        className="sf-persistence-card"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="sf-persistence-logo">
          <Database size={36} />
        </div>

        <h1>ScenarioForge</h1>

        <p>Restoring your workspace...</p>

        <LoaderCircle
          size={28}
          className="sf-persistence-spinner"
          aria-hidden="true"
        />

        <span className="sf-persistence-caption">
          Loading saved games from local storage.
        </span>
      </section>
    </main>
  );
}
