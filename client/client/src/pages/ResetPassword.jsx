import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import PasswordField from "../components/PasswordField";
import api, { getErrorMessage } from "../api/client";

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/api/auth/reset-password", { token, password });

      // Any session on this device ended with the old password.
      localStorage.removeItem("token");
      navigate("/login", {
        replace: true,
        state: { notice: "Password changed. You can log in now." },
      });
    } catch (err) {
      setError(getErrorMessage(err, "Could not change the password. Please try again."));
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="This link is incomplete">
        <p>Open the full link from your email, or ask for a new one.</p>
        <Link to="/forgot-password" className="button">Get a new link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" intro="You'll be logged out on other devices.">
      {error && (
        <div className="message error" role="alert">
          {error} <Link to="/forgot-password">Get a new link</Link>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <PasswordField label="New password" value={password} onChange={setPassword} isNew />

        <button type="submit" className="button wide" disabled={loading}>
          {loading ? "Changing..." : "Change password"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default ResetPassword;
