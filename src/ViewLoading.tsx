

import { Component, type ReactNode } from "react";

export function ViewLoading() {
  return (
    <div role="status" aria-live="polite" style={{ minHeight: 640, display: "flex", alignItems: "center", justifyContent: "center", color: "#cfc3e2" }}>
      Loading chart…
    </div>
  );
}

export class ViewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div role="alert" style={{ minHeight: 240, padding: 24, color: "#fbf7ff" }}>
          <p>This view could not be loaded. Your saved profiles are still on this device.</p>
          <button type="button" onClick={() => window.location.reload()}>Reload and try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
