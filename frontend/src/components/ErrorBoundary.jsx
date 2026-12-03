import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected rendering error occurred.",
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ paddingTop: "4rem" }}>
          <div className="state-card" role="alert">
            <AlertTriangle size={40} color="var(--primary)" aria-hidden="true" />
            <h1>Something went wrong</h1>
            <p style={{ color: "var(--muted)", maxWidth: 460 }}>{this.state.message}</p>
            <button type="button" className="btn btn-primary" onClick={this.handleReset}>
              <RotateCcw size={16} aria-hidden="true" />
              Return to CineBook Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
