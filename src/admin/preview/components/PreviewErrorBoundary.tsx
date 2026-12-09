import { Component } from "react";

import type { ErrorInfo, ReactNode } from "react";

import { AlertTriangle, RotateCcw } from "lucide-react";

interface PreviewErrorBoundaryProps {
  children: ReactNode;

  onError: (message: string) => void;

  onRestart: () => void;
}

interface PreviewErrorBoundaryState {
  hasError: boolean;

  message: string;
}

export default class PreviewErrorBoundary extends Component<
  PreviewErrorBoundaryProps,
  PreviewErrorBoundaryState
> {
  state: PreviewErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): PreviewErrorBoundaryState {
    return {
      hasError: true,

      message: error.message || "An unexpected runtime error occurred.",
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ScenarioForge Preview]", error, errorInfo);

    this.props.onError(error.message || "Preview runtime error.");
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="sf-preview-error" role="alert">
          <AlertTriangle size={42} />

          <h2>Preview Runtime Error</h2>

          <p>The game encountered an unexpected error during preview.</p>

          <pre>{this.state.message}</pre>

          <button
            type="button"
            className="sf-preview-button"
            onClick={this.props.onRestart}
          >
            <RotateCcw size={17} />
            Restart Preview
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
