"use client";

import React from "react";
import { ApiRequestError } from "@/lib/api";

interface Props { children: React.ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorFallback extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const status = this.state.error instanceof ApiRequestError
      ? this.state.error.status : 500;

    if (status === 401) {
      if (typeof window !== "undefined") window.location.href = "/auth/login";
      return null;
    }

    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-6xl font-bold text-gray-300">{status}</p>
          <p className="text-lg text-gray-600 mt-2">
            {status === 403 ? "Access Denied — ZTA Block" : "Something went wrong"}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }
}
