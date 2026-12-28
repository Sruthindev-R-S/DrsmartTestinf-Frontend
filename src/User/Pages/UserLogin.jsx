import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { loginUser } from "../../api";
import { profilesStorageKey, userProfileStorageKey } from "../data/profiles";
import "./UserAuth.css";

export default function UserLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("Signing in...");
    setIsSubmitting(true);

    try {
      const response = await loginUser({
        email: email.trim(),
        password,
      });

      const user = response.user || response;
      if (!user?.id && !user?.email) {
        throw new Error("Login response did not include valid user details.");
      }

      window.localStorage.setItem(userProfileStorageKey, JSON.stringify(user));
      const savedProfiles = JSON.parse(window.localStorage.getItem(profilesStorageKey) || "[]");
      const profile = {
        id: user.id || `profile-${Date.now()}`,
        name: user.name || "Patient",
        age: user.age ?? "",
        email: user.email || email.trim(),
        phone: user.phone_number || "",
      };
      window.localStorage.setItem(
        profilesStorageKey,
        JSON.stringify([...savedProfiles.filter((item) => item.id !== profile.id), profile])
      );
      navigate("/User/profile");
    } catch (err) {
      setError(err.message || "Unable to sign in. Please verify your credentials.");
      setStatus("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="user-auth-page">
      <Navbar />

      <section className="user-auth-hero">
        <div className="user-auth-container">
          <div className="user-auth-header">
            <div className="user-auth-badge">Patient &amp; Family Portal</div>
            <h1 className="user-auth-title">
              Welcome to <span className="user-auth-highlight">Dr Smart</span>
            </h1>
            <p className="user-auth-subtitle">
              Sign in to manage doctor appointments, check live token status, and access family medical history.
            </p>

            <div className="user-tab-bar" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="user-tab-btn active"
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                className="user-tab-btn"
                onClick={() => navigate("/User/registration")}
              >
                Create Account
              </button>
            </div>
          </div>

          <div className="user-auth-card">
            <div className="user-card-intro">
              <h3>Patient Sign In</h3>
              <p>Enter your email address and password to access your account.</p>
            </div>

            {error && (
              <div className="user-auth-status error" role="alert">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {status && !error && (
              <div className="user-auth-status info" role="status">
                <span>{status}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="user-auth-form">
              <div className="user-field-group">
                <label htmlFor="user-login-email">
                  Email Address <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  id="user-login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className="user-field-group">
                <label htmlFor="user-login-password">
                  Password <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  id="user-login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="user-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Signing in..." : "Sign In to Account"}
              </button>

              <div className="user-card-footer">
                <p className="user-switch-prompt">
                  Don&apos;t have an account yet?{" "}
                  <button
                    type="button"
                    className="user-link-btn"
                    onClick={() => navigate("/User/registration")}
                  >
                    Register here
                  </button>
                </p>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}