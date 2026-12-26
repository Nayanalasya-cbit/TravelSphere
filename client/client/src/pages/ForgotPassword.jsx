import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import api, { getErrorMessage } from "../api/client";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [answer, setAnswer] = useState(null); // { message, linkIsInTerminal }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/api/auth/forgot-password", { email });
      setAnswer(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not send the link. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  if (answer) {
    return (
      <AuthLayout title={answer.linkIsInTerminal ? "Email is not set up" : "Check your email"}>
        {answer.linkIsInTerminal ? (
          <p className="message warning">
            Email isn&apos;t set up on this server yet, so nothing was sent. If the account exists,
            the reset link is in the server&apos;s terminal.
          </p>
        ) : (
          <p>{answer.message}</p>
        )}
        <p className="muted">You asked for {email}. The link works for 30 minutes.</p>
        <div className="button-row">
          <button type="button" className="button secondary" onClick={() => setAnswer(null)}>
            Use another email
          </button>
          <Link to="/login" className="button">Back to login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      intro="Enter your account email and we'll send you a link to choose a new password."
    >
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

        <button type="submit" className="button wide" disabled={loading}>
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <Link to="/login">Back to login</Link>
    </AuthLayout>
  );
}

export default ForgotPassword;
