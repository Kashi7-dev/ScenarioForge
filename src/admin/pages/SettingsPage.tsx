import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent } from "react";

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Cloud,
  Database,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Download,
  FileArchive,
  Upload,
} from "lucide-react";

import { useGameStore } from "../stores/useGameStore";
import { useMediaStore } from "../stores/useMediaStore";

import { gamePersistenceService } from "../../persistence/services/gamePersistenceService";
import { mediaPersistenceService } from "../../persistence/services/mediaPersistenceService";

import { usePersistenceStore } from "../../persistence/stores/usePersistenceStore";
import { useMediaPersistenceStore } from "../../persistence/stores/useMediaPersistenceStore";

import "./SettingsPage.css";
import { downloadBackup } from "../../persistence/backup/backupService";

import { validateBackupFile } from "../../persistence/backup/backupValidation";

import { restoreWorkspaceBackup } from "../../persistence/backup/backupRestoreCoordinator";

import type { BackupValidationResult } from "../../persistence/backup/types";
type StorageSummary = Awaited<
  ReturnType<typeof mediaPersistenceService.getStorageSummary>
>;

type StatusTone = "good" | "warning" | "error" | "neutral";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function formatDate(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString();
}

function getStatusTone(status: string): StatusTone {
  switch (status) {
    case "ready":
    case "saved":
    case "success":
      return "good";

    case "loading":
    case "pending":
    case "saving":
      return "warning";

    case "error":
      return "error";

    default:
      return "neutral";
  }
}

function StatusIndicator({ status, label }: { status: string; label: string }) {
  const tone = getStatusTone(status);

  return (
    <span className={`sf-dashboard-status sf-dashboard-status--${tone}`}>
      {tone === "good" ? (
        <CheckCircle2 size={14} />
      ) : tone === "error" ? (
        <AlertCircle size={14} />
      ) : tone === "warning" ? (
        <RefreshCw size={14} />
      ) : (
        <Activity size={14} />
      )}

      {label}
    </span>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
  description,
  tone = "neutral",
}: {
  icon: typeof Database;
  title: string;
  value: string;
  description: string;
  tone?: StatusTone;
}) {
  return (
    <article className="sf-dashboard-card">
      <div className="sf-dashboard-card-top">
        <div className="sf-dashboard-card-icon">
          <Icon size={20} />
        </div>

        <span className="sf-dashboard-card-title">{title}</span>
      </div>

      <div className={`sf-dashboard-metric sf-dashboard-metric--${tone}`}>
        {value}
      </div>

      <p className="sf-dashboard-card-description">{description}</p>
    </article>
  );
}

export default function SettingsPage() {
  const games = useGameStore((state) => state.games);

  const mediaAssets = useMediaStore((state) => state.assets);

  const hydrationStatus = usePersistenceStore((state) => state.hydrationStatus);

  const saveStatus = usePersistenceStore((state) => state.saveStatus);

  const lastGameSavedAt = usePersistenceStore((state) => state.lastSavedAt);

  const hydrationError = usePersistenceStore((state) => state.hydrationError);

  const saveError = usePersistenceStore((state) => state.saveError);

  const recoverySummary = usePersistenceStore((state) => state.recoverySummary);

  const recoveryIssues = usePersistenceStore((state) => state.recoveryIssues);

  const recoveryAt = usePersistenceStore((state) => state.recoveryAt);

  const mediaHydrationStatus = useMediaPersistenceStore(
    (state) => state.hydrationStatus,
  );

  const mediaOperationStatus = useMediaPersistenceStore(
    (state) => state.operationStatus,
  );

  const mediaPendingOperations = useMediaPersistenceStore(
    (state) => state.pendingOperations,
  );

  const mediaLastSavedAt = useMediaPersistenceStore(
    (state) => state.lastSavedAt,
  );

  const mediaHydrationError = useMediaPersistenceStore(
    (state) => state.hydrationError,
  );

  const mediaOperationError = useMediaPersistenceStore(
    (state) => state.operationError,
  );

  const [storageSummary, setStorageSummary] = useState<StorageSummary | null>(
    null,
  );

  const [refreshing, setRefreshing] = useState(false);

  const [retryingWorkspace, setRetryingWorkspace] = useState(false);

  const [retryingGameSave, setRetryingGameSave] = useState(false);

  const [retryingMedia, setRetryingMedia] = useState(false);

  const [diagnosticsError, setDiagnosticsError] = useState<string | null>(null);
  // ==========================================
  // BACKUP & RESTORE STATE
  // ==========================================

  const [creatingBackup, setCreatingBackup] = useState(false);

  const [validatingBackup, setValidatingBackup] = useState(false);

  const [restoringBackup, setRestoringBackup] = useState(false);

  const [selectedBackupName, setSelectedBackupName] = useState<string | null>(
    null,
  );

  const [backupValidation, setBackupValidation] =
    useState<BackupValidationResult | null>(null);

  const [backupError, setBackupError] = useState<string | null>(null);

  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);

  const backupBusy = creatingBackup || validatingBackup || restoringBackup;
  const refreshDiagnostics = useCallback(async () => {
    setRefreshing(true);
    setDiagnosticsError(null);

    try {
      const summary = await mediaPersistenceService.getStorageSummary();

      setStorageSummary(summary);
    } catch (error) {
      setDiagnosticsError(
        error instanceof Error
          ? error.message
          : "Unable to load storage diagnostics.",
      );
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    mediaPersistenceService
      .getStorageSummary()
      .then((summary) => {
        if (!active) return;
        setStorageSummary(summary);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDiagnosticsError(
          error instanceof Error
            ? error.message
            : "Unable to load storage diagnostics.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRetryWorkspace = async () => {
    setRetryingWorkspace(true);

    try {
      await gamePersistenceService.initialize();
      await refreshDiagnostics();
    } catch {
      // The persistence store already contains the initialization error.
    } finally {
      setRetryingWorkspace(false);
    }
  };

  const handleRetryGameSave = async () => {
    setRetryingGameSave(true);

    try {
      await gamePersistenceService.retrySave();
      await refreshDiagnostics();
    } catch {
      // The persistence store already contains the save error.
    } finally {
      setRetryingGameSave(false);
    }
  };

  const handleRetryMediaHydration = async () => {
    setRetryingMedia(true);

    try {
      await useMediaStore.getState().hydrateMedia();
      await refreshDiagnostics();
    } catch {
      // The media persistence store already contains the hydration error.
    } finally {
      setRetryingMedia(false);
    }
  };
  // ==========================================
  // CREATE BACKUP
  // ==========================================

  const handleCreateBackup = async () => {
    if (backupBusy) return;

    setCreatingBackup(true);
    setBackupError(null);
    setBackupSuccess(null);

    try {
      await downloadBackup();

      setBackupSuccess("Workspace backup downloaded successfully.");
    } catch (error) {
      setBackupError(
        error instanceof Error
          ? error.message
          : "Unable to create workspace backup.",
      );
    } finally {
      setCreatingBackup(false);
    }
  };

  // ==========================================
  // SELECT AND VALIDATE BACKUP
  // ==========================================

  const handleBackupFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.currentTarget.files?.[0];

    event.currentTarget.value = "";

    if (!file || backupBusy) return;

    setSelectedBackupName(file.name);
    setBackupValidation(null);
    setBackupError(null);
    setBackupSuccess(null);
    setValidatingBackup(true);

    try {
      const result = await validateBackupFile(file);

      setBackupValidation(result);

      if (!result.preview.valid) {
        setBackupError(result.preview.errors.join(" "));
      }
    } catch (error) {
      setBackupError(
        error instanceof Error
          ? error.message
          : "Unable to validate backup file.",
      );
    } finally {
      setValidatingBackup(false);
    }
  };

  // ==========================================
  // RESTORE BACKUP
  // ==========================================

  const handleRestoreBackup = async () => {
    if (backupBusy) return;

    const validation = backupValidation;

    if (
      !validation?.preview.valid ||
      !validation.manifest ||
      !validation.mediaBlobs
    ) {
      setBackupError("Please select a valid backup file first.");
      return;
    }

    const confirmed = window.confirm(
      [
        "Are you sure you want to restore this workspace backup?",
        "",
        `Games: ${validation.preview.gameCount}`,
        `Media: ${validation.preview.mediaCount}`,
        "",
        "This operation will REPLACE all existing Games and Media.",
        "Current workspace data will be lost.",
        "Settings are not included in this restore operation.",
      ].join("\n"),
    );

    if (!confirmed) return;

    setRestoringBackup(true);
    setBackupError(null);
    setBackupSuccess(null);

    try {
      await restoreWorkspaceBackup(validation.manifest, validation.mediaBlobs);

      setBackupSuccess(
        "Workspace restored successfully. Games and Media have been synchronized.",
      );

      setBackupValidation(null);
      setSelectedBackupName(null);

      await refreshDiagnostics();
    } catch (error) {
      setBackupError(
        error instanceof Error
          ? error.message
          : "Workspace restoration failed.",
      );
    } finally {
      setRestoringBackup(false);
    }
  };

  const totalMedia = storageSummary?.totalAssets ?? mediaAssets.length;

  const totalBytes = storageSummary?.totalBytes ?? 0;

  const unresolvedIssues = recoverySummary
    ? recoverySummary.missing + recoverySummary.invalid
    : recoveryIssues.length;

  const recoveryTone: StatusTone =
    unresolvedIssues > 0 ? "warning" : recoverySummary ? "good" : "neutral";

  return (
    <div className="admin-page sf-settings-page">
      <div className="admin-page-heading sf-settings-heading">
        <div>
          <span className="admin-eyebrow">WORKSPACE</span>

          <h1>Settings</h1>

          <p>Monitor workspace persistence, storage and recovery health.</p>
        </div>

        <button
          type="button"
          className="sf-dashboard-refresh"
          onClick={() => void refreshDiagnostics()}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "sf-spinning" : ""} />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* SYSTEM OVERVIEW */}

      <section className="sf-dashboard-section">
        <div className="sf-dashboard-section-heading">
          <div>
            <h2>System Overview</h2>
            <p>Current status of your workspace services.</p>
          </div>
        </div>

        <div className="sf-dashboard-grid">
          <MetricCard
            icon={Database}
            title="Database"
            value={hydrationStatus === "ready" ? "Connected" : hydrationStatus}
            description="IndexedDB workspace initialization"
            tone={getStatusTone(hydrationStatus)}
          />

          <MetricCard
            icon={Save}
            title="Game Autosave"
            value={saveStatus}
            description={
              lastGameSavedAt
                ? `Last saved: ${formatDate(lastGameSavedAt)}`
                : "No successful save recorded yet"
            }
            tone={getStatusTone(saveStatus)}
          />

          <MetricCard
            icon={ImageIcon}
            title="Media Assets"
            value={String(totalMedia)}
            description={`${storageSummary?.localCount ?? 0} local · ${storageSummary?.remoteCount ?? 0} remote · ${storageSummary?.publicCount ?? 0} public`}
          />

          <MetricCard
            icon={HardDrive}
            title="Storage Used"
            value={formatBytes(totalBytes)}
            description="Total binary media storage"
          />
        </div>
      </section>

      {/* GAME PERSISTENCE */}

      <section className="sf-dashboard-section">
        <div className="sf-dashboard-section-heading">
          <div>
            <h2>Game Persistence</h2>
            <p>Game data hydration and automatic saving.</p>
          </div>

          <StatusIndicator
            status={saveStatus}
            label={`Autosave: ${saveStatus}`}
          />
        </div>

        <div className="sf-dashboard-panel">
          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Database size={17} />
              Workspace initialization
            </div>

            <StatusIndicator status={hydrationStatus} label={hydrationStatus} />
          </div>

          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Save size={17} />
              Game save status
            </div>

            <StatusIndicator status={saveStatus} label={saveStatus} />
          </div>

          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Clock3 size={17} />
              Last successful game save
            </div>

            <span className="sf-dashboard-detail-value">
              {formatDate(lastGameSavedAt)}
            </span>
          </div>

          {hydrationError && (
            <div className="sf-dashboard-alert sf-dashboard-alert--error">
              <AlertCircle size={18} />

              <div>
                <strong>Workspace initialization failed</strong>
                <p>{hydrationError}</p>

                <button
                  type="button"
                  className="sf-dashboard-action"
                  onClick={() => void handleRetryWorkspace()}
                  disabled={retryingWorkspace}
                >
                  <RotateCcw size={14} />
                  {retryingWorkspace ? "Retrying..." : "Retry initialization"}
                </button>
              </div>
            </div>
          )}

          {saveError && (
            <div className="sf-dashboard-alert sf-dashboard-alert--error">
              <AlertCircle size={18} />

              <div>
                <strong>Game autosave failed</strong>
                <p>{saveError}</p>

                <button
                  type="button"
                  className="sf-dashboard-action"
                  onClick={() => void handleRetryGameSave()}
                  disabled={retryingGameSave}
                >
                  <RotateCcw size={14} />
                  {retryingGameSave ? "Retrying..." : "Retry game save"}
                </button>
              </div>
            </div>
          )}

          {!hydrationError && !saveError && (
            <div className="sf-dashboard-success">
              <CheckCircle2 size={17} />
              No active Game Persistence errors.
            </div>
          )}
        </div>
      </section>

      {/* MEDIA PERSISTENCE */}

      <section className="sf-dashboard-section">
        <div className="sf-dashboard-section-heading">
          <div>
            <h2>Media Persistence</h2>
            <p>Media hydration, write queue and binary storage.</p>
          </div>

          <StatusIndicator
            status={mediaHydrationStatus}
            label={`Hydration: ${mediaHydrationStatus}`}
          />
        </div>

        <div className="sf-dashboard-panel">
          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <ImageIcon size={17} />
              Media hydration
            </div>

            <StatusIndicator
              status={mediaHydrationStatus}
              label={mediaHydrationStatus}
            />
          </div>

          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Activity size={17} />
              Media write operations
            </div>

            <span className="sf-dashboard-detail-value">
              {mediaPendingOperations} pending
            </span>
          </div>

          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Save size={17} />
              Last successful media operation
            </div>

            <span className="sf-dashboard-detail-value">
              {formatDate(mediaLastSavedAt)}
            </span>
          </div>

          <div className="sf-dashboard-detail-row">
            <div className="sf-dashboard-detail-label">
              <Cloud size={17} />
              Media operation status
            </div>

            <StatusIndicator
              status={mediaOperationStatus}
              label={mediaOperationStatus}
            />
          </div>

          <div className="sf-dashboard-storage-breakdown">
            <div>
              <span>Local assets</span>
              <strong>{storageSummary?.localCount ?? "—"}</strong>
            </div>

            <div>
              <span>Remote assets</span>
              <strong>{storageSummary?.remoteCount ?? "—"}</strong>
            </div>

            <div>
              <span>Public assets</span>
              <strong>{storageSummary?.publicCount ?? "—"}</strong>
            </div>

            <div>
              <span>Binary storage</span>
              <strong>{formatBytes(totalBytes)}</strong>
            </div>
          </div>

          {mediaHydrationError && (
            <div className="sf-dashboard-alert sf-dashboard-alert--error">
              <AlertCircle size={18} />

              <div>
                <strong>Media hydration failed</strong>
                <p>{mediaHydrationError}</p>

                <button
                  type="button"
                  className="sf-dashboard-action"
                  onClick={() => void handleRetryMediaHydration()}
                  disabled={retryingMedia}
                >
                  <RotateCcw size={14} />
                  {retryingMedia ? "Retrying..." : "Retry media hydration"}
                </button>
              </div>
            </div>
          )}

          {mediaOperationError && (
            <div className="sf-dashboard-alert sf-dashboard-alert--error">
              <AlertCircle size={18} />

              <div>
                <strong>Media operation failed</strong>
                <p>{mediaOperationError}</p>
                <span className="sf-dashboard-note">
                  The failed write is not automatically replayed. Retry the
                  corresponding action from the Media Library or Editor.
                </span>
              </div>
            </div>
          )}

          {!mediaHydrationError && !mediaOperationError && (
            <div className="sf-dashboard-success">
              <CheckCircle2 size={17} />
              No active Media Persistence errors.
            </div>
          )}
        </div>
      </section>

      {/* WORKSPACE RECOVERY */}

      <section className="sf-dashboard-section">
        <div className="sf-dashboard-section-heading">
          <div>
            <h2>Workspace Recovery</h2>
            <p>Diagnostics for media references in saved games.</p>
          </div>

          <StatusIndicator
            status={recoveryTone}
            label={
              unresolvedIssues > 0
                ? `${unresolvedIssues} unresolved`
                : recoverySummary
                  ? "No unresolved references"
                  : "Not available"
            }
          />
        </div>

        <div className="sf-dashboard-panel">
          {recoverySummary ? (
            <>
              <div className="sf-dashboard-recovery-grid">
                <div>
                  <span>Total references</span>
                  <strong>{recoverySummary.totalReferences}</strong>
                </div>

                <div>
                  <span>Recovered</span>
                  <strong className="sf-text-success">
                    {recoverySummary.recovered}
                  </strong>
                </div>

                <div>
                  <span>Unchanged</span>
                  <strong>{recoverySummary.unchanged}</strong>
                </div>

                <div>
                  <span>Missing</span>
                  <strong className="sf-text-warning">
                    {recoverySummary.missing}
                  </strong>
                </div>

                <div>
                  <span>Invalid</span>
                  <strong className="sf-text-danger">
                    {recoverySummary.invalid}
                  </strong>
                </div>

                <div>
                  <span>Changed games</span>
                  <strong>{recoverySummary.changedGames}</strong>
                </div>
              </div>

              <div className="sf-dashboard-detail-row">
                <div className="sf-dashboard-detail-label">
                  <Clock3 size={17} />
                  Last recovery run
                </div>

                <span className="sf-dashboard-detail-value">
                  {formatDate(recoveryAt)}
                </span>
              </div>
            </>
          ) : (
            <div className="sf-dashboard-empty">
              <ShieldCheck size={24} />
              <p>
                Recovery diagnostics will appear after workspace initialization.
              </p>
            </div>
          )}

          {recoveryIssues.length > 0 && (
            <div className="sf-dashboard-issues">
              <div className="sf-dashboard-issues-heading">
                <AlertTriangle size={17} />
                <strong>Unresolved media references</strong>
              </div>

              {recoveryIssues.slice(0, 8).map((issue, index) => (
                <div
                  className="sf-dashboard-issue"
                  key={`${issue.gameId}-${issue.nodeId}-${issue.code}-${index}`}
                >
                  <div className="sf-dashboard-issue-heading">
                    <strong>{issue.code}</strong>

                    <span>{issue.nodeType}</span>
                  </div>

                  <p>{issue.message}</p>

                  <span className="sf-dashboard-issue-meta">
                    Game: {issue.gameId} · Node: {issue.nodeId}
                  </span>
                </div>
              ))}

              {recoveryIssues.length > 8 && (
                <p className="sf-dashboard-note">
                  Showing 8 of {recoveryIssues.length} issues.
                </p>
              )}
            </div>
          )}

          {recoverySummary && recoveryIssues.length === 0 && (
            <div className="sf-dashboard-success">
              <ShieldCheck size={17} />
              All checked media references are healthy.
            </div>
          )}
        </div>
      </section>
      {/* WORKSPACE BACKUP & RESTORE */}

      <section className="sf-dashboard-section">
        <div className="sf-dashboard-section-heading">
          <div>
            <h2>Workspace Backup & Restore</h2>
            <p>Export your workspace or restore it from a previous backup.</p>
          </div>

          <StatusIndicator
            status={
              restoringBackup
                ? "loading"
                : backupValidation?.preview.valid
                  ? "ready"
                  : "neutral"
            }
            label={
              restoringBackup
                ? "Restoring"
                : backupValidation?.preview.valid
                  ? "Backup validated"
                  : "Backup available"
            }
          />
        </div>

        <div className="sf-dashboard-panel sf-backup-panel">
          {/* CREATE BACKUP */}

          <div className="sf-backup-action">
            <div className="sf-backup-action-info">
              <div className="sf-dashboard-card-icon">
                <Download size={20} />
              </div>

              <div>
                <strong>Create Workspace Backup</strong>
                <p>
                  Export all Games and Media into a downloadable ZIP archive.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="sf-dashboard-refresh"
              onClick={() => void handleCreateBackup()}
              disabled={backupBusy}
            >
              <Download size={16} />

              {creatingBackup ? "Creating..." : "Download Backup"}
            </button>
          </div>

          <div className="sf-backup-divider" />

          {/* RESTORE BACKUP */}

          <div className="sf-backup-action-info">
            <div className="sf-dashboard-card-icon">
              <Upload size={20} />
            </div>

            <div>
              <strong>Restore Workspace Backup</strong>
              <p>
                Select a previously exported ZIP file to validate and restore
                your workspace.
              </p>
            </div>
          </div>

          <div className="sf-backup-file-input">
            <label htmlFor="sf-backup-file">
              <FileArchive size={17} />
              Select Backup ZIP
            </label>

            <input
              id="sf-backup-file"
              type="file"
              accept=".zip,application/zip"
              onChange={(event) => void handleBackupFileChange(event)}
              disabled={backupBusy}
            />

            {selectedBackupName && (
              <span className="sf-backup-filename">{selectedBackupName}</span>
            )}
          </div>

          {validatingBackup && (
            <div className="sf-dashboard-alert sf-dashboard-alert--info">
              <RefreshCw size={17} className="sf-spinning" />
              <div>
                <strong>Validating backup...</strong>
                <p>Checking manifest and local media files.</p>
              </div>
            </div>
          )}

          {/* BACKUP PREVIEW */}

          {backupValidation && (
            <div className="sf-backup-preview">
              <div className="sf-backup-preview-heading">
                <div>
                  <h3>Backup Preview</h3>
                  <p>
                    {backupValidation.preview.createdAt
                      ? `Created: ${formatDate(
                          backupValidation.preview.createdAt,
                        )}`
                      : "Creation date unavailable"}
                  </p>
                </div>

                <StatusIndicator
                  status={backupValidation.preview.valid ? "ready" : "error"}
                  label={backupValidation.preview.valid ? "Valid" : "Invalid"}
                />
              </div>

              <div className="sf-dashboard-recovery-grid">
                <div>
                  <span>Games</span>
                  <strong>{backupValidation.preview.gameCount}</strong>
                </div>

                <div>
                  <span>Total Media</span>
                  <strong>{backupValidation.preview.mediaCount}</strong>
                </div>

                <div>
                  <span>Local Media</span>
                  <strong>{backupValidation.preview.localMediaCount}</strong>
                </div>

                <div>
                  <span>Remote Media</span>
                  <strong>{backupValidation.preview.remoteMediaCount}</strong>
                </div>

                <div>
                  <span>Public Media</span>
                  <strong>{backupValidation.preview.publicMediaCount}</strong>
                </div>

                <div>
                  <span>Binary Size</span>
                  <strong>
                    {formatBytes(backupValidation.preview.totalMediaBytes)}
                  </strong>
                </div>
              </div>

              {backupValidation.preview.errors.length > 0 && (
                <div className="sf-dashboard-alert sf-dashboard-alert--error">
                  <AlertCircle size={17} />

                  <div>
                    <strong>Backup validation errors</strong>

                    {backupValidation.preview.errors.map((error, index) => (
                      <p key={`${error}-${index}`}>{error}</p>
                    ))}
                  </div>
                </div>
              )}

              {backupValidation.preview.warnings.length > 0 && (
                <div className="sf-dashboard-alert sf-dashboard-alert--warning">
                  <AlertTriangle size={17} />

                  <div>
                    <strong>Backup warnings</strong>

                    {backupValidation.preview.warnings.map((warning, index) => (
                      <p key={`${warning}-${index}`}>{warning}</p>
                    ))}
                  </div>
                </div>
              )}

              {backupValidation.preview.valid && (
                <div className="sf-dashboard-success">
                  <CheckCircle2 size={17} />
                  Backup passed validation and is ready to restore.
                </div>
              )}

              <button
                type="button"
                className="sf-dashboard-action sf-backup-restore-button"
                onClick={() => void handleRestoreBackup()}
                disabled={
                  backupBusy ||
                  !backupValidation.preview.valid ||
                  !backupValidation.manifest ||
                  !backupValidation.mediaBlobs
                }
              >
                <RotateCcw size={16} />

                {restoringBackup
                  ? "Restoring Workspace..."
                  : "Restore Workspace"}
              </button>
            </div>
          )}

          {/* OPERATION STATUS */}

          {backupError && (
            <div className="sf-dashboard-alert sf-dashboard-alert--error">
              <AlertCircle size={18} />

              <div>
                <strong>Backup / Restore Error</strong>
                <p>{backupError}</p>
              </div>
            </div>
          )}

          {backupSuccess && (
            <div className="sf-dashboard-success">
              <CheckCircle2 size={17} />
              {backupSuccess}
            </div>
          )}

          <div className="sf-backup-warning">
            <AlertTriangle size={17} />

            <p>
              Restoring a backup replaces all existing Games and Media. Export a
              backup of your current workspace before restoring if you need to
              preserve it.
            </p>
          </div>
        </div>
      </section>
      {/* DIAGNOSTICS FOOTER */}

      <section className="sf-dashboard-footer">
        <div>
          <h3>Workspace Diagnostics</h3>
          <p>
            {games.length} games · {mediaAssets.length} hydrated media assets
          </p>
        </div>

        <button
          type="button"
          className="sf-dashboard-refresh"
          onClick={() => void refreshDiagnostics()}
          disabled={refreshing}
        >
          <RefreshCw size={15} />
          Refresh diagnostics
        </button>
      </section>

      {diagnosticsError && (
        <div className="sf-dashboard-alert sf-dashboard-alert--error">
          <AlertCircle size={18} />
          <div>
            <strong>Unable to refresh storage diagnostics</strong>
            <p>{diagnosticsError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
