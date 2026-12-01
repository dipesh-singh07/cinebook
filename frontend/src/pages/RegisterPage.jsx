import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/";

  const [name, setName] = useState("");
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
      await register({ name, email, password });
      toast.success("Account created! Welcome to CineBook.");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, "Registration failed.");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <section className="auth-card" aria-labelledby="register-title">
        <h1 id="register-title" style={{ fontSize: "1.65rem", fontWeight: 800 }}>
          Create your account
        </h1>
        <p style={{ color: "var(--muted)", marginTop: "0.35rem", fontSize: "0.92rem" }}>
          Book seats in seconds and carry digital QR tickets everywhere.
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
            <label htmlFor="register-name" className="field-label">
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
            />
          </div>

          <div className="field-group">
            <label htmlFor="register-email" className="field-label">
              Email address
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="field-label">
              Password
            </label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                aria-describedby="register-password-hint"
                style={{ width: "100%", paddingRight: "2.8rem" }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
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
            <span id="register-password-hint" style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
              Minimum 6 characters.
            </span>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <UserPlus size={17} aria-hidden="true" />
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p style={{ marginTop: "1.25rem", color: "var(--muted)", fontSize: "0.9rem" }}>
          Already have an account?{" "}
          <Link to="/login" state={location.state} style={{ color: "var(--primary)", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
};

export default RegisterPage;
