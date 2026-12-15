import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { getStoredDoctorProfile, normalizeDoctorProfile, saveDoctorProfile } from "../data/doctorProfile";
import { getDoctorProfile, updateDoctorProfile, verifyDoctorEmail } from "../../api";
import "../styles/DoctorPortal.css";

import { formatDateDisplay } from "../../utils/dateFormat";
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function profileToForm(profile) {
  const doctor = normalizeDoctorProfile(profile);
  return {
    name: doctor.name,
    email: doctor.email,
    phoneNumber: doctor.phoneNumber,
    specialty: doctor.specialty,
    qualifications: doctor.qualifications,
    sessionTimes: doctor.sessionTimes.length ? doctor.sessionTimes : [""],
    leaveDates: doctor.leaveDates.length ? doctor.leaveDates : [""],
    workingDays: doctor.workingDays,
  };
}

function profileFromResponse(response) {
  return response?.doctor || response?.profile || response;
}

function buildProfileChanges(original, form) {
  const changes = {};
  if (form.name.trim() !== original.name) changes.name = form.name.trim();
  if (form.email.trim() !== original.email) changes.email = form.email.trim();
  if (form.phoneNumber.trim() !== original.phoneNumber) changes.phone_number = form.phoneNumber.trim();
  if (form.specialty.trim() !== original.specialty) changes.specialty = form.specialty.trim();

  const qualifications = form.qualifications.split(",").map((item) => item.trim()).filter(Boolean);
  const originalQualifications = original.medical_qualifications;
  if (JSON.stringify(qualifications) !== JSON.stringify(originalQualifications)) {
    changes.medical_qualifications = qualifications;
  }

  const consultationTimes = form.sessionTimes.map((item) => item.trim()).filter(Boolean);
  if (JSON.stringify(consultationTimes) !== JSON.stringify(original.sessionTimes)) {
    changes.consultation_time = consultationTimes;
  }

  const leaveDates = form.leaveDates.filter(Boolean);
  if (JSON.stringify(leaveDates) !== JSON.stringify(original.leaveDates)) {
    changes.leave_dates = leaveDates;
  }

  if (JSON.stringify(form.workingDays) !== JSON.stringify(original.workingDays)) {
    changes.available_days = form.workingDays;
  }
  return changes;
}

export default function SettingsDr() {
  const [doctor, setDoctor] = useState(() => getStoredDoctorProfile() || normalizeDoctorProfile());
  const [form, setForm] = useState(() => profileToForm(getStoredDoctorProfile() || {}));
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getDoctorProfile()
      .then((response) => {
        if (!active) return;
        const cachedDoctor = getStoredDoctorProfile() || {};
        const loadedDoctor = saveDoctorProfile({ ...cachedDoctor, ...profileFromResponse(response) });
        setDoctor(loadedDoctor);
        setForm(profileToForm(loadedDoctor));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load your doctor profile.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateList(field, index, value) {
    setForm((current) => ({
      ...current,
      [field]: current[field].map((item, itemIndex) => itemIndex === index ? value : item),
    }));
  }

  function handleCancel() {
    setForm(profileToForm(doctor));
    setIsEditing(false);
    setError("");
    setStatus("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("");

    if (!form.name.trim() || form.name.trim().length > 120) {
      setError("Name must be between 1 and 120 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    const phoneDigits = form.phoneNumber.replace(/\D/g, "");
    if (!/^\+?[\d\s()-]+$/.test(form.phoneNumber.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError("Phone number must contain 7 to 15 digits.");
      return;
    }
    if (form.specialty.trim().length > 120) {
      setError("Specialty must be 120 characters or fewer.");
      return;
    }
    if (!form.workingDays.every((day) => weekdays.includes(day))) {
      setError("Select valid clinic days.");
      return;
    }

    const changes = buildProfileChanges(doctor, form);
    if (Object.keys(changes).length === 0) {
      setIsEditing(false);
      setStatus("No profile changes to save.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await updateDoctorProfile(changes);
      const updatedDoctor = saveDoctorProfile({ ...doctor, ...profileFromResponse(response) });
      setDoctor(updatedDoctor);
      setForm(profileToForm(updatedDoctor));
      setIsEditing(false);
      if (changes.email) {
        setNeedsEmailVerification(true);
        setStatus("Profile saved. Enter the verification code sent to your new email address.");
      } else {
        setStatus("Doctor profile updated successfully.");
      }
    } catch (requestError) {
      if (requestError.status === 502 && changes.email) {
        const savedProfile = requestError.data?.doctor || requestError.data?.profile || requestError.data;
        if (savedProfile?.email) {
          const updatedDoctor = saveDoctorProfile({ ...doctor, ...savedProfile });
          setDoctor(updatedDoctor);
          setForm(profileToForm(updatedDoctor));
        } else {
          const updatedDoctor = saveDoctorProfile({ ...doctor, email: form.email.trim(), verified: false });
          setDoctor(updatedDoctor);
          setForm(profileToForm(updatedDoctor));
        }
        setIsEditing(false);
        setNeedsEmailVerification(true);
        setError("Your new email was saved, but the verification email could not be sent. It still needs verification.");
      } else {
        setError(requestError.message || "Unable to update your doctor profile.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleVerifyEmail(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (!otp.trim()) {
      setError("Enter the verification code sent to your new email address.");
      return;
    }

    setIsVerifying(true);
    try {
      await verifyDoctorEmail({ email: doctor.email, otp: otp.trim() });
      const verifiedDoctor = saveDoctorProfile({ ...doctor, verified: true });
      setDoctor(verifiedDoctor);
      setNeedsEmailVerification(false);
      setOtp("");
      setStatus("Email verified successfully.");
    } catch (verificationError) {
      setError(verificationError.message || "Unable to verify the new email address.");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Dr Smart · Clinic Configuration</div>
                <h1 className="doctor-page-title">
                  Doctor &amp; <span className="doctor-title-highlight">Clinic Settings</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Update your professional profile, consultation sessions, leave dates, and clinic availability.
                </p>
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container" style={{ padding: "32px 24px 60px" }}>
          <div className="doc-settings-card">
            <div className="settings-profile-header">
              <div className="doctor-chip-avatar" style={{ width: "64px", height: "64px", fontSize: "1.5rem" }}>
                {doctor.name ? doctor.name.replace(/^Dr\.\s*/i, "").trim()[0]?.toUpperCase() || "D" : "D"}
              </div>
              <div>
                <h2 className="settings-header-name">{doctor.name || "Doctor Profile"}</h2>
                <p className="settings-header-role">{doctor.specialty || "Medical Practitioner"} · {doctor.qualifications || "MBBS"}</p>
                <span className="settings-header-ref">Clinic Ref: {doctor.bookingNumber || "Assigned by server"}</span>
              </div>
            </div>

            {isLoading && <p role="status">Loading doctor profile…</p>}
            {error && <div className="dr-status-message error" role="alert">{error}</div>}
            {status && !error && <div className="dr-status-message success" role="status">{status}</div>}

            {needsEmailVerification ? (
              <form onSubmit={handleVerifyEmail}>
                <div className="settings-section-divider">
                  <h3 className="settings-section-title">Verify New Email</h3>
                  <p className="settings-section-desc">Enter the code sent to {doctor.email}.</p>
                </div>
                <div className="settings-group">
                  <label htmlFor="doctor-email-otp">Verification code</label>
                  <input
                    id="doctor-email-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value)}
                    required
                  />
                </div>
                <div className="settings-action-row">
                  <button type="submit" className="btn-settings-save" disabled={isVerifying}>
                    {isVerifying ? "Verifying…" : "Verify Email"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="settings-fields-grid">
                  <div className="settings-group">
                    <label htmlFor="doctor-name">Doctor Name</label>
                    <input id="doctor-name" type="text" maxLength={120} value={form.name} onChange={(event) => setField("name", event.target.value)} readOnly={!isEditing} required />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-id">Clinic Reference</label>
                    <input id="doctor-id" type="text" value={doctor.bookingNumber} readOnly />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-email">Contact Email</label>
                    <input id="doctor-email" type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} readOnly={!isEditing} required />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-phone">Clinic Contact Phone</label>
                    <input id="doctor-phone" type="tel" value={form.phoneNumber} onChange={(event) => setField("phoneNumber", event.target.value)} readOnly={!isEditing} required />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-qualifications">Professional Qualifications</label>
                    <input id="doctor-qualifications" type="text" value={form.qualifications} onChange={(event) => setField("qualifications", event.target.value)} readOnly={!isEditing} placeholder="e.g. MBBS, MD" />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-specialty">Specialty / Department</label>
                    <input id="doctor-specialty" type="text" maxLength={120} value={form.specialty} onChange={(event) => setField("specialty", event.target.value)} readOnly={!isEditing} placeholder="e.g. General Medicine" />
                  </div>
                </div>

                <div className="settings-section-divider">
                  <h3 className="settings-section-title">Consultation Session Slots</h3>
                  <p className="settings-section-desc">Define the session ranges patients can book.</p>
                </div>
                <div className="slot-inputs-list">
                  {form.sessionTimes.map((sessionTime, index) => (
                    <div className="slot-input-row" key={`session-${index}`}>
                      <input type="text" aria-label={`Session time ${index + 1}`} placeholder="e.g. 10:00 AM - 02:00 PM" value={sessionTime} onChange={(event) => updateList("sessionTimes", index, event.target.value)} readOnly={!isEditing} />
                      {isEditing && form.sessionTimes.length > 1 && <button className="btn-remove-slot" type="button" onClick={() => setForm((current) => ({ ...current, sessionTimes: current.sessionTimes.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}
                    </div>
                  ))}
                </div>
                {isEditing && <button className="btn-add-slot" type="button" onClick={() => setForm((current) => ({ ...current, sessionTimes: [...current.sessionTimes, ""] }))}>+ Add Session Slot</button>}

                <div className="settings-section-divider">
                  <h3 className="settings-section-title">Doctor Leave Dates</h3>
                  <p className="settings-section-desc">Bookings will be unavailable on these dates.</p>
                </div>
                <div className="slot-inputs-list">
                  {form.leaveDates.map((leaveDate, index) => (
                    <div className="slot-input-row" key={`leave-${index}`}>
                      <div><input type="date" aria-label={`Leave date ${index + 1}`} value={leaveDate} onChange={(event) => updateList("leaveDates", index, event.target.value)} readOnly={!isEditing} />{leaveDate && <span style={{ display: "block", marginTop: "6px", color: "#64748b", fontSize: "0.78rem" }}>Formatted: {formatDateDisplay(leaveDate)}</span>}</div>
                      {isEditing && form.leaveDates.length > 1 && <button className="btn-remove-slot" type="button" onClick={() => setForm((current) => ({ ...current, leaveDates: current.leaveDates.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}
                    </div>
                  ))}
                </div>
                {isEditing && <button className="btn-add-slot" type="button" onClick={() => setForm((current) => ({ ...current, leaveDates: [...current.leaveDates, ""] }))}>+ Add Leave Date</button>}

                <div className="settings-section-divider">
                  <h3 className="settings-section-title">Weekly Clinic Days</h3>
                  <p className="settings-section-desc">Choose recurring consultation days.</p>
                </div>
                <div className="weekdays-toggle-grid">
                  {weekdays.map((day) => {
                    const checked = form.workingDays.includes(day);
                    return (
                      <label key={day} className={`weekday-pill-check ${checked ? "checked" : ""}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!isEditing}
                          onChange={(event) => setForm((current) => ({
                            ...current,
                            workingDays: event.target.checked
                              ? [...current.workingDays, day]
                              : current.workingDays.filter((item) => item !== day),
                          }))}
                        />
                        <span>{day}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="settings-action-row">
                  {isEditing ? (
                    <>
                      <button type="submit" className="btn-settings-save" disabled={isSaving || isLoading}>
                        {isSaving ? "Saving…" : "Save Settings"}
                      </button>
                      <button type="button" className="btn-settings-edit" onClick={handleCancel} disabled={isSaving}>Cancel</button>
                    </>
                  ) : (
                    <button type="button" className="btn-settings-save" onClick={() => { setError(""); setStatus(""); setIsEditing(true); }} disabled={isLoading || Boolean(error)}>
                      Edit Clinic Settings
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
