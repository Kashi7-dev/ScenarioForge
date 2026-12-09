import type {
  ValidationIssue,
  ValidationSummary,
  ValidationSeverity,
} from "./types";

// ==========================================
// CHECK EMPTY STRING
// ==========================================

export function isBlank(value: string | undefined | null): boolean {
  return typeof value !== "string" || value.trim().length === 0;
}

// ==========================================
// FIND DUPLICATE IDS
// ==========================================

export function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) {
      duplicates.add(id);
    } else {
      seen.add(id);
    }
  }

  return [...duplicates];
}

// ==========================================
// CREATE VALIDATION SUMMARY
// ==========================================

export function createValidationSummary(
  issues: ValidationIssue[],
): ValidationSummary {
  const summary: ValidationSummary = {
    total: issues.length,
    errors: 0,
    warnings: 0,
    infos: 0,
  };

  for (const issue of issues) {
    switch (issue.severity) {
      case "error":
        summary.errors++;
        break;

      case "warning":
        summary.warnings++;
        break;

      case "info":
        summary.infos++;
        break;
    }
  }

  return summary;
}

// ==========================================
// SEVERITY PRIORITY
// ==========================================

const SEVERITY_PRIORITY: Record<ValidationSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};

// ==========================================
// SORT VALIDATION ISSUES
// ==========================================

export function sortValidationIssues(
  issues: ValidationIssue[],
): ValidationIssue[] {
  return [...issues].sort(
    (first, second) =>
      SEVERITY_PRIORITY[first.severity] - SEVERITY_PRIORITY[second.severity],
  );
}

// ==========================================
// CHECK BLOCKING ERRORS
// ==========================================

export function hasValidationErrors(issues: ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === "error");
}
