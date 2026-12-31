import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../components/AuthLayout";
import { registerUser } from "../../api";
import { profilesStorageKey } from "../../data/patient/profiles";

const initialForm = {
  name: "",
  age: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

export default function UserRegistration() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialForm);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match. Please verify.");
      return;
    }

    setIsSubmitting(true);
    setStatus("Creating your account...");

    try {
      const response = await registerUser({
        name: formData.name.trim(),
        age: Number(formData.age),
        email: formData.email.trim(),
        phone_number: formData.phone.trim(),
        password: formData.password,
      });

      const savedProfiles = JSON.parse(window.localStorage.getItem(profilesStorageKey) || "[]");
      const registeredUser = response.user || response.profile || response;
      const profile = {
        id: registeredUser.id || `profile-${Date.now()}`,
        name: registeredUser.name || formData.name.trim(),
        age: registeredUser.age || Number(formData.age),
        email: registeredUser.email || formData.email.trim(),
        phone: registeredUser.phone_number || formData.phone.trim(),
      };
      window.localStorage.setItem(profilesStorageKey, JSON.stringify([...savedProfiles, profile]));
      setStatus(response.message || "Account created successfully! Redirecting to login...");
      setFormData(initialForm);

      setTimeout(() => {
        navigate("/User/login");
      }, 1200);
    } catch (err) {
      setError(err.message || "Unable to register user.");
      setStatus("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout patient wide icon="profile" title="Patient registration" subtitle="Create an account to book visits for you and your family.">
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
        <div className="dr-status-message success" role="status">
          <span>{status}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="auth-row">
          <div className="auth-group">
            <label htmlFor="user-name">
              Full Name
            </label>
            <input
              id="user-name"
              name="name"
              type="text"
              placeholder="Enter full name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-group">
            <label htmlFor="user-age">
              Age
            </label>
            <input
              id="user-age"
              name="age"
              type="number"
              min="1"
              max="125"
              placeholder="Enter age"
              value={formData.age}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="auth-row">
          <div className="auth-group">
            <label htmlFor="user-email">
              Email Address
            </label>
            <input
              id="user-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-group">
            <label htmlFor="user-phone">
              Mobile Number
            </label>
            <input
              id="user-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Enter mobile number"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="auth-row">
          <div className="auth-group">
            <label htmlFor="user-password">
              Password
            </label>
            <input
              id="user-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Create strong password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-group">
            <label htmlFor="user-confirm-password">
              Confirm Password
            </label>
            <input
              id="user-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Confirm password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating account..." : "Complete Registration"}
        </button>

        <div className="auth-switch">
          <p>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/User/login")}
            >
              Sign in here
            </button>
          </p>
        </div>
      </form>
    </AuthLayout>
  );
}
