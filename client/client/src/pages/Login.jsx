import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import PasswordField from "../components/PasswordField";
import api, { getErrorMessage } from "../api/client";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const notice = searchParams.has("expired")
    ? "Your session has expired. Please log in again."
    : location.state?.notice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/api/auth/login", { email, password });

      localStorage.setItem("token", res.data.token);
      navigate(location.state?.from ?? "/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please try again."));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Log in">
      {notice && !error && <div className="message" role="status">{notice}</div>}
      {error && <div className="message error" role="alert">{error}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="field">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <PasswordField label="Password" value={password} onChange={setPassword} />

        <button type="submit" className="button wide" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <Link to="/forgot-password">Forgot your password?</Link>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export default Login;
