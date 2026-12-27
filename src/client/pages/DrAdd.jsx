import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import TimeSlotSelector from "../components/TimeSlotSelector";
import { registerDoctor, verifyDoctorEmail } from "../../api";
import { getNextSuggestedTimeRange } from "../../utils/timeSlot";
import "./DrLogin.css";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  qualifications: ["MBBS, MD"],
  times: ["09:00 AM - 12:00 PM"],
  wdates: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  dailyPatientCount: "",
};

export default function DrAdd() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialForm);
  const [activeSlotPicker, setActiveSlotPicker] = useState(null);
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
    if (field === "times") {
      const nextIndex = formData.times.length;
      const suggested = getNextSuggestedTimeRange(formData.times);
      setFormData({ ...formData, times: [...formData.times, suggested] });
      setActiveSlotPicker({ index: nextIndex, field: "start" });
      return;
    }
    setFormData({ ...formData, [field]: [...formData[field], ""] });
  }

  function removeEntry(field, index) {
    if (formData[field].length === 1) return;
    if (field === "times") {
      setActiveSlotPicker((current) => {
        if (!current) return null;
        if (current.index === index) return null;
        if (current.index > index) return { ...current, index: current.index - 1 };
        return current;
      });
    }
    setFormData({
      ...formData,
      [field]: formData[field].filter((_, entryIndex) => entryIndex !== index),
    });
  }

  function handleWeekdayToggle(day) {
    const wdates = formData.wdates.includes(day)
      ? formData.wdates.filter((d) => d !== day)
      : [...formData.wdates, day];
    setFormData({ ...formData, wdates });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match. Please verify your password entry.");
      return;
    }

    if (formData.wdates.length === 0) {
      setError("Please select at least one available operating day.");
      return;
    }

    const cleanTimes = formData.times.filter(Boolean);
    if (cleanTimes.length === 0) {
      setError("Please select at least one consultation session slot.");
      return;
    }

    setIsSubmitting(true);
    setStatus("Registering doctor profile...");

    try {
      const response = await registerDoctor({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone_number: formData.phone.trim(),
        medical_qualifications: formData.qualifications.filter(Boolean),
        available_days: formData.wdates,
        consultation_time: cleanTimes.join(", "),
        count: Number(formData.dailyPatientCount),
      });

      setStatus(response.message || "Verification email sent successfully! Please enter the OTP sent to your email.");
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
    setError("");
    setStatus("");

    if (!otp.trim()) {
      setError("Please enter the 4-digit verification code.");
      return;
    }

    setIsVerifying(true);
    try {
      const response = await verifyDoctorEmail({
        email: formData.email.trim(),
        otp: otp.trim(),
      });

      setStatus(response.message || "Doctor verified successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/Dr/login");
      }, 1500);
    } catch (err) {
      setError(err.message || "Invalid OTP code.");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="dr-login-page">
      <Navbar />

      <main className="dr-login-hero">
        <div className="dr-login-container">
          <div className="dr-login-header">
            <div className="dr-badge">Dr Smart · Clinic Network</div>
            <h1 className="dr-login-title">
              Doctor & Clinic <span className="dr-title-highlight">Registration</span>
            </h1>
            <p className="dr-login-subtitle">
              Join Dr Smart. Create your provider profile, set consultation slots, and manage appointments.
            </p>
          </div>

          <div className="dr-login-card">
            <div className="dr-card-header">
              <h2 className="dr-card-title">
                {needsVerification ? "Verify Email Address" : "Provider Onboarding"}
              </h2>
              <p className="dr-card-desc">
                {needsVerification
                  ? `Enter the 4-digit OTP sent to ${formData.email}`
                  : "Fill in your clinical credentials and availability schedule."}
              </p>
            </div>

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
                <div className="dr-form-group">
                  <label htmlFor="reg-otp">
                    4-Digit Verification OTP <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <input
                    id="reg-otp"
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 4829"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="dr-submit-btn"
                  disabled={isVerifying}
                  style={{ marginTop: "12px" }}
                >
                  {isVerifying ? "Verifying OTP..." : "Verify Email & Complete"}
                </button>

                <div className="dr-card-footer">
                  <button
                    type="button"
                    className="btn-link-action"
                    onClick={() => setNeedsVerification(false)}
                  >
                    Edit Registration Details
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="dr-form-group">
                  <label htmlFor="reg-name">
                    Full Name <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    placeholder="e.g. Dr. Sarah Johnson"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="dr-form-row">
                  <div className="dr-form-group">
                    <label htmlFor="reg-email">
                      Email Address <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      placeholder="doctor@hospital.org"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="dr-form-group">
                    <label htmlFor="reg-phone">
                      Phone Number <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      placeholder="e.g. +1234567890"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="dr-form-row">
                  <div className="dr-form-group">
                    <label htmlFor="reg-password">
                      Account Password <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      id="reg-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="dr-form-group">
                    <label htmlFor="reg-confirm-password">
                      Confirm Password <span style={{ color: "#dc2626" }}>*</span>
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

                <div className="dr-form-group">
                  <label>Medical Qualifications</label>
                  {formData.qualifications.map((qual, index) => (
                    <div className="dynamic-entry-row" key={`qual-${index}`}>
                      <input
                        type="text"
                        placeholder="e.g. MBBS, MD - Cardiology"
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

                <div className="dr-form-group">
                  <label>Consultation Session Slots</label>
                  {formData.times.map((time, index) => (
                    <div className="dynamic-entry-row" key={`time-${index}`}>
                      <TimeSlotSelector
                        value={time}
                        labelPrefix={`Session slot ${index + 1}`}
                        emptyPlaceholder="Select session time"
                        openField={activeSlotPicker?.index === index ? activeSlotPicker.field : null}
                        onOpenFieldChange={(field) =>
                          setActiveSlotPicker((current) => {
                            if (field) return { index, field };
                            return current?.index === index ? null : current;
                          })
                        }
                        onChange={(nextValue) => updateEntry("times", index, nextValue)}
                        onRemove={
                          formData.times.length > 1
                            ? () => removeEntry("times", index)
                            : undefined
                        }
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-add-entry"
                    onClick={() => addEntry("times")}
                  >
                    + Add Time Slot
                  </button>
                </div>

                <div className="dr-form-group">
                  <label htmlFor="reg-daily-patient-count">
                    Daily Patient Limit <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <input
                    id="reg-daily-patient-count"
                    name="dailyPatientCount"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="e.g. 25"
                    value={formData.dailyPatientCount}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="dr-form-group">
                  <label>Clinic Operating Days</label>
                  <div className="weekday-checklist">
                    {weekdays.map((day) => {
                      const isChecked = formData.wdates.includes(day);
                      return (
                        <label
                          key={day}
                          className={`weekday-chip ${isChecked ? "checked" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleWeekdayToggle(day)}
                          />
                          <span>{day}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="dr-submit-btn"
                  disabled={isSubmitting}
                  style={{ marginTop: "12px" }}
                >
                  {isSubmitting ? "Creating Doctor Profile..." : "Register Doctor & Clinic"}
                </button>

                <div className="dr-card-footer">
                  <p className="dr-switch-prompt">
                    Already registered your clinic?{" "}
                    <button
                      type="button"
                      className="btn-link-action"
                      onClick={() => navigate("/Dr/login")}
                    >
                      Back to Doctor Sign In
                    </button>
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
