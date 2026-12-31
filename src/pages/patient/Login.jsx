import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout, { AuthField } from "../../components/AuthLayout";
import { loginUser } from "../../api";
import { profilesStorageKey, userProfileStorageKey } from "../../data/patient/profiles";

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
    <AuthLayout patient icon="profile" title="Patient login" subtitle="Sign in to book appointments and manage your family profiles.">
      {error && (
        <div className="dr-status-message error" role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {status && !error && (
        <div className="dr-status-message info" role="status">
          <span>{status}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <AuthField id="user-login-email" label="Email address" type="email" autoComplete="username"
          placeholder="Enter your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
        <AuthField id="user-login-password" label="Password" type="password" autoComplete="current-password"
          placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <button className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
        <p className="auth-switch">
          New to DrSmart?{" "}
          <button type="button" onClick={() => navigate("/User/registration")}>Create an account</button>
        </p>
      </form>
    </AuthLayout>
  );
}
