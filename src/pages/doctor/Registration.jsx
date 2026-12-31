import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../components/AuthLayout";
import WeeklySchedule from "../../components/doctor/WeeklySchedule";
import { registerDoctor, verifyDoctorEmail } from "../../api";
import { scheduleError } from "../../data/doctor/doctorSchedule";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  qualifications: [""],
  schedule: {},
  sessionCapacity: "",
};

export default function DoctorRegistration() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialForm);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [otp, setOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value });
  }

  function updateEntry(field, index, value) {
    const entries = [...formData[field]];
    entries[index] = value;
    setFormData({ ...formData, [field]: entries });
  }

  function addEntry(field) {
    setFormData({ ...formData, [field]: [...formData[field], ""] });
  }

  function removeEntry(field, index) {
    if (formData[field].length === 1) return;
    setFormData({
      ...formData,
      [field]: formData[field].filter((_, entryIndex) => entryIndex !== index),
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    window.scrollTo(0, 0);
    setError("");
    setStatus("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match. Please verify your password entry.");
      return;
    }

    const scheduleIssue = scheduleError(formData.schedule, true);
    if (scheduleIssue) {
      setError(scheduleIssue);
      return;
    }

    setIsSubmitting(true);
    setStatus("Registering doctor profile...");

    try {
      await registerDoctor({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone_number: formData.phone.trim(),
        medical_qualifications: formData.qualifications.filter(Boolean),
        schedule: formData.schedule,
        count: Number(formData.sessionCapacity),
      });

      setStatus("");
      setNeedsVerification(true);
    } catch (err) {
      setError(err.message || "Unable to register doctor.");
      setStatus("");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    window.scrollTo(0, 0);
    setError("");
    setStatus("");

    if (!otp.trim()) {
      setError("Enter your verification code.");
      return;
    }

    setIsVerifying(true);
    try {
      await verifyDoctorEmail({ email: formData.email.trim(), otp: otp.trim() });
      navigate("/Dr/login", { replace: true, state: { email: formData.email.trim(), verified: true } });
    } catch (err) {
      setError(err.message || "Invalid OTP code.");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <AuthLayout wide={!needsVerification} icon={needsVerification ? "mail" : "clinic"}
      title={needsVerification ? "Verify your email" : "Doctor registration"}
      subtitle={needsVerification ? `Enter the code sent to ${formData.email.trim()}.`
        : "Create a doctor profile and set your clinic hours."}>
      {error && (
        <div className="dr-status-message error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {status && !error && (
        <div className="dr-status-message success" role="status">
          <span>{status}</span>
        </div>
      )}

      {needsVerification ? (
        <form onSubmit={handleVerifyOtp}>
          <div className="auth-group">
            <label htmlFor="reg-otp">
              Verification code
            </label>
            <input
              id="reg-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter your code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isVerifying}
          >
            {isVerifying ? "Verifying OTP..." : "Verify Email & Complete"}
          </button>

          <div className="auth-switch">
            <button
              type="button"
              onClick={() => setNeedsVerification(false)}
            >
              Edit registration details
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="auth-group">
            <label htmlFor="reg-name">
              Full Name
            </label>
            <input
              id="reg-name"
              name="name"
              type="text"
              placeholder="Enter full name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-row">
            <div className="auth-group">
              <label htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-group">
              <label htmlFor="reg-phone">
                Phone Number
              </label>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                placeholder="Enter phone number"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="auth-row">
            <div className="auth-group">
              <label htmlFor="reg-password">
                Account Password
              </label>
              <input
                id="reg-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-group">
              <label htmlFor="reg-confirm-password">
                Confirm Password
              </label>
              <input
                id="reg-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="auth-group">
            <label>Medical Qualifications</label>
            {formData.qualifications.map((qual, index) => (
              <div className="dynamic-entry-row" key={`qual-${index}`}>
                <input
                  type="text"
                  aria-label={`Qualification ${index + 1}`}
                    placeholder="Enter medical qualification"
                  value={qual}
                  onChange={(event) => updateEntry("qualifications", index, event.target.value)}
                  required
                />
                {formData.qualifications.length > 1 && (
                  <button
                    type="button"
                    className="btn-remove-entry"
                    onClick={() => removeEntry("qualifications", index)}
                    aria-label="Remove qualification"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn-add-entry"
              onClick={() => addEntry("qualifications")}
            >
              + Add Qualification
            </button>
          </div>

          <WeeklySchedule
            schedule={formData.schedule}
            onChange={(schedule) => setFormData((current) => ({ ...current, schedule }))}
            disabled={isSubmitting}
          />

          <div className="auth-group">
            <label htmlFor="reg-daily-patient-count">
              Patient limit per session
            </label>
            <input
              id="reg-daily-patient-count"
              name="sessionCapacity"
              type="number"
              min="1"
              step="1"
              placeholder="Enter patients per session"
              value={formData.sessionCapacity}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating Doctor Profile..." : "Register as a doctor"}
          </button>

          <div className="auth-switch">
            <p>
              Already registered?{" "}
              <button
                type="button"
                onClick={() => navigate("/Dr/login")}
              >
                Sign in
              </button>
            </p>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
