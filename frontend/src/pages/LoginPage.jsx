import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await login({ email, password });
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, "Login failed.");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <section className="auth-card" aria-labelledby="login-title">
        <h1 id="login-title" style={{ fontSize: "1.65rem", fontWeight: 800 }}>
          Sign in to CineBook
        </h1>
        <p style={{ color: "var(--muted)", marginTop: "0.35rem", fontSize: "0.92rem" }}>
          Access your movie tickets, fast checkout, and show bookings.
        </p>

        <form className="form-stack" onSubmit={handleSubmit}>
          {error && (
            <div
              role="alert"
              style={{
                padding: "0.75rem 0.9rem",
                borderRadius: "var(--radius-sm)",
                background: "rgba(239, 68, 68, 0.14)",
                border: "1px solid rgba(239, 68, 68, 0.38)",
                color: "#fecaca",
                fontSize: "0.88rem",
              }}
            >
              {error}
            </div>
          )}

          <div className="field-group">
            <label htmlFor="login-email" className="field-label">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="field-group">
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                style={{ width: "100%", paddingRight: "2.8rem" }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: "absolute",
                  right: "0.55rem",
                  width: 34,
                  height: 34,
                  display: "grid",
                  placeItems: "center",
                  color: "var(--muted)",
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <LogIn size={17} aria-hidden="true" />
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p style={{ marginTop: "1.25rem", color: "var(--muted)", fontSize: "0.9rem" }}>
          New to CineBook?{" "}
          <Link to="/register" state={location.state} style={{ color: "var(--primary)", fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </section>
    </div>
  );
};

export default LoginPage;
