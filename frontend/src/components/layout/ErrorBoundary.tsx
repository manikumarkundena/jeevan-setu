"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || "Unexpected rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-[#F4CBC3] bg-[#FDF0ED] p-8 text-center">
          <AlertTriangle className="h-7 w-7 text-[#B54230]" />
          <h2 className="mt-3 text-base font-semibold text-[#202923]">Something went wrong</h2>
          <p className="mt-1 max-w-md text-xs text-[#718078] font-secondary">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: "" })}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#E8EBE5] bg-white px-4 py-2 text-xs font-medium text-[#202923] hover:bg-[#FAF9F5]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
