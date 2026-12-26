import { Component } from "react";

// React only supports error boundaries as class components.
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h1>Something went wrong</h1>
        <p>Your saved trips are safe. Reload the page to continue.</p>
        <button onClick={() => window.location.reload()}>Reload page</button>
      </div>
    );
  }
}

export default ErrorBoundary;
