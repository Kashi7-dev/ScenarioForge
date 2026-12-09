import { useMemo, useState } from "react";

import {
  AlertCircle,
  AlertTriangle,
  Info,
  Search,
  CheckCircle,
  ArrowRight,
} from "lucide-react";

import type { Game } from "../../../../types/game";

import type { ValidationIssue } from "../../../../validation";

type SeverityFilter = "all" | "error" | "warning" | "info";

interface ValidationIssueListProps {
  game: Game;

  issues: ValidationIssue[];

  onNavigate: (issue: ValidationIssue) => void;
}

const FILTERS: {
  value: SeverityFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "error", label: "Errors" },
  { value: "warning", label: "Warnings" },
  { value: "info", label: "Info" },
];

function getIssueLocation(game: Game, issue: ValidationIssue): string {
  if (issue.sceneId) {
    const scene = game.scenes.find((item) => item.id === issue.sceneId);

    return `Scene: ${scene?.title ?? issue.sceneId}`;
  }

  if (issue.endingId) {
    const ending = game.endings.find((item) => item.id === issue.endingId);

    return `Ending: ${ending?.title ?? issue.endingId}`;
  }

  return `Game: ${game.title}`;
}

function canNavigateToIssue(game: Game, issue: ValidationIssue): boolean {
  if (issue.sceneId) {
    return game.scenes.some((scene) => scene.id === issue.sceneId);
  }

  if (issue.endingId) {
    return game.endings.some((ending) => ending.id === issue.endingId);
  }

  return issue.category === "stat";
}

export default function ValidationIssueList({
  game,
  issues,
  onNavigate,
}: ValidationIssueListProps) {
  const [filter, setFilter] = useState<SeverityFilter>("all");

  const [search, setSearch] = useState("");

  const filteredIssues = useMemo(() => {
    const query = search.trim().toLowerCase();

    return issues.filter((issue) => {
      const matchesSeverity = filter === "all" || issue.severity === filter;

      const searchableText = [
        issue.code,
        issue.category,
        issue.message,
        issue.suggestion ?? "",
        getIssueLocation(game, issue),
      ]
        .join(" ")
        .toLowerCase();

      return matchesSeverity && searchableText.includes(query);
    });
  }, [game, issues, filter, search]);

  return (
    <section className="validation-card">
      <div className="validation-section-heading">
        <AlertCircle size={22} />
        <h3>Validation Issues</h3>

        <span className="validation-result-count">
          {filteredIssues.length}
          {" / "}
          {issues.length}
        </span>
      </div>

      <div className="validation-toolbar">
        <label className="validation-search">
          <Search size={18} />

          <input
            type="search"
            aria-label="Search validation issues"
            placeholder="Search validation issues..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <div className="validation-filters">
          {FILTERS.map((item) => {
            const count =
              item.value === "all"
                ? issues.length
                : issues.filter((issue) => issue.severity === item.value)
                    .length;

            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                className={
                  filter === item.value
                    ? "validation-filter is-active"
                    : "validation-filter"
                }
                onClick={() => setFilter(item.value)}
              >
                {item.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="validation-empty">
          <CheckCircle size={36} />

          <h3>
            {issues.length === 0 ? "No issues found" : "No matching issues"}
          </h3>

          <p>
            {issues.length === 0
              ? "No issues were reported by the executed rules."
              : "Try changing your search or filter."}
          </p>
        </div>
      ) : (
        <div className="validation-issue-list">
          {filteredIssues.map((issue, index) => {
            const SeverityIcon =
              issue.severity === "error"
                ? AlertCircle
                : issue.severity === "warning"
                  ? AlertTriangle
                  : Info;

            const navigable = canNavigateToIssue(game, issue);

            return (
              <details
                key={`${issue.code}-${issue.sceneId ?? ""}-${issue.endingId ?? ""}-${index}`}
                className={`validation-issue validation-issue-${issue.severity}`}
              >
                <summary>
                  <SeverityIcon size={21} />

                  <div className="validation-issue-heading">
                    <strong>{issue.code}</strong>

                    <span>{getIssueLocation(game, issue)}</span>

                    <p>{issue.message}</p>
                  </div>

                  <span className="validation-severity">{issue.severity}</span>
                </summary>

                <div className="validation-issue-details">
                  <p>Category: {issue.category}</p>

                  {issue.suggestion && (
                    <div className="validation-suggestion">
                      <strong>Suggested fix</strong>

                      <p>{issue.suggestion}</p>
                    </div>
                  )}

                  {navigable && (
                    <button
                      type="button"
                      className="admin-button admin-button-secondary"
                      onClick={() => onNavigate(issue)}
                    >
                      Go to affected item
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </section>
  );
}
