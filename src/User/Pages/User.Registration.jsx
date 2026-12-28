import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { registerUser } from "../../api";
import { profilesStorageKey } from "../data/profiles";
import "./UserAuth.css";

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
    <div className="user-auth-page">
      <Navbar />

      <section className="user-auth-hero">
        <div className="user-auth-container">
          <div className="user-auth-header">
            <div className="user-auth-badge">Patient &amp; Family Portal</div>
            <h1 className="user-auth-title">
              Create an <span className="user-auth-highlight">Account</span>
            </h1>
            <p className="user-auth-subtitle">
              Join Dr Smart to book appointments easily for you and your family members.
            </p>

            <div className="user-tab-bar" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected="false"
                className="user-tab-btn"
                onClick={() => navigate("/User/login")}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="user-tab-btn active"
              >
                Create Account
              </button>
            </div>
          </div>

          <div className="user-auth-card">
            <div className="user-card-intro">
              <h3>Patient Registration</h3>
              <p>Enter your details below to register your personal medical profile.</p>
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
              <div className="user-auth-status success" role="status">
                <span>{status}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="user-auth-form">
              <div className="user-form-row">
                <div className="user-field-group">
                  <label htmlFor="user-name">
                    Full Name <span style={{ color: "#dc2626" }}>*</span>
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

                <div className="user-field-group">
                  <label htmlFor="user-age">
                    Age <span style={{ color: "#dc2626" }}>*</span>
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

              <div className="user-form-row">
                <div className="user-field-group">
                  <label htmlFor="user-email">
                    Email Address <span style={{ color: "#dc2626" }}>*</span>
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

                <div className="user-field-group">
                  <label htmlFor="user-phone">
                    Mobile Number <span style={{ color: "#dc2626" }}>*</span>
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

              <div className="user-form-row">
                <div className="user-field-group">
                  <label htmlFor="user-password">
                    Password <span style={{ color: "#dc2626" }}>*</span>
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

                <div className="user-field-group">
                  <label htmlFor="user-confirm-password">
                    Confirm Password <span style={{ color: "#dc2626" }}>*</span>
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
                className="user-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating account..." : "Complete Registration"}
              </button>

              <div className="user-card-footer">
                <p className="user-switch-prompt">
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="user-link-btn"
                    onClick={() => navigate("/User/login")}
                  >
                    Sign in here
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