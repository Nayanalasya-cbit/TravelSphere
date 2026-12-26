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
      <main className="page" role="alert">
        <h1>Something went wrong</h1>
        <p>Your saved trips are safe. Reload the page to continue.</p>
        <button className="button" onClick={() => window.location.reload()}>Reload page</button>
      </main>
    );
  }
}

export default ErrorBoundary;
