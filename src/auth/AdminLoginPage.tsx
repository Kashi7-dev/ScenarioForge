import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthProvider";

export default function AdminLoginPage() {
  const { user, loading, signIn } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <div style={styles.center}>Checking session...</div>;
  }

  if (user) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const message = await signIn(email.trim(), password);

      if (message) {
        setError(message);
        return;
      }

      const requestedPath = (
        location.state as { from?: { pathname?: string } } | null
      )?.from?.pathname;

      const destination =
        requestedPath?.startsWith("/admin") && requestedPath !== "/admin/login"
          ? requestedPath
          : "/admin";

      navigate(destination, { replace: true });
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <div style={styles.logo}>SF</div>

        <h1 style={styles.title}>ScenarioForge</h1>
        <p style={styles.subtitle}>Admin Studio</p>

        <label htmlFor="email" style={styles.label}>
          Email
        </label>

        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@example.com"
          style={styles.input}
        />

        <label htmlFor="password" style={styles.label}>
          Password
        </label>

        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          style={styles.input}
        />

        {error && (
          <div role="alert" style={styles.error}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !email.trim() || !password}
          style={{
            ...styles.button,
            opacity: submitting ? 0.65 : 1,
          }}
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>

        <p style={styles.footer}>Authorized administrators only</p>
      </form>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 20,
    background: "#0f172a",
    fontFamily: "Arial, sans-serif",
  },
  center: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    padding: 32,
    borderRadius: 16,
    background: "#ffffff",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    display: "grid",
    placeItems: "center",
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: 700,
    fontSize: 20,
    marginBottom: 16,
  },
  title: {
    margin: 0,
    fontSize: 26,
    color: "#0f172a",
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 28,
    color: "#64748b",
  },
  label: {
    marginBottom: 8,
    marginTop: 14,
    fontSize: 14,
    fontWeight: 600,
    color: "#334155",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontSize: 15,
    outlineColor: "#2563eb",
  },
  button: {
    marginTop: 24,
    padding: 13,
    border: 0,
    borderRadius: 8,
    background: "#2563eb",
    color: "#ffffff",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  },
  error: {
    marginTop: 14,
    padding: 10,
    borderRadius: 8,
    background: "#fee2e2",
    color: "#b91c1c",
    fontSize: 13,
  },
  footer: {
    marginTop: 22,
    marginBottom: 0,
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 12,
  },
};
