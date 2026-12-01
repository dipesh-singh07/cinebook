import { Link } from "react-router-dom";

const NotFoundPage = () => {
  return (
    <div className="container" style={{ paddingTop: "4rem" }}>
      <div className="state-card">
        <h1 style={{ fontSize: "2.25rem" }}>404 — Page Not Found</h1>
        <p style={{ color: "var(--muted)" }}>
          The screen you are looking for does not exist or has moved.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to CineBook Home
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
