import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import DoctorLeaveManager from "../components/DoctorLeaveManager";
import WeeklySchedule from "../components/WeeklySchedule";
import UpdatePasswordModal from "../components/UpdatePasswordModal";
import { getStoredDoctorProfile, normalizeDoctorProfile, saveDoctorProfile } from "../data/doctorProfile";
import { getDoctorLeaves, getDoctorProfile, updateDoctorProfile, verifyDoctorEmail } from "../../api";
import { scheduleError, weekdays } from "../data/doctorSchedule";
import "../styles/DoctorPortal.css";

function profileToForm(profile) {
  const doctor = normalizeDoctorProfile(profile);
  return {
    name: doctor.name,
    email: doctor.email,
    phoneNumber: doctor.phoneNumber,
    specialty: doctor.specialty,
    qualifications: doctor.qualifications,
    schedule: doctor.schedule,
  };
}

function profileFromResponse(response) {
  return response?.doctor || response?.profile || response;
}

function mergeProfileData(cachedDoctor, serverProfile) {
  const base = { ...(cachedDoctor || {}) };
  const incoming = serverProfile && typeof serverProfile === "object" ? serverProfile : {};
  if ("consultation_time" in incoming || "session_times" in incoming || "sessionTimes" in incoming) {
    delete base.sessionTimes;
    if (!("schedule" in incoming)) delete base.schedule;
  }
  if ("leave_dates" in incoming || "leaveDates" in incoming) {
    delete base.leaveDates;
  }
  if ("leave_slots" in incoming || "leaveSlots" in incoming) {
    delete base.leaveSlots;
  }
  if ("available_days" in incoming || "workingDays" in incoming || "working_days" in incoming) {
    delete base.workingDays;
  }
  if ("medical_qualifications" in incoming || "qualifications" in incoming) {
    delete base.qualifications;
  }
  return saveDoctorProfile({ ...base, ...incoming });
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

  if (weekdays.some((day) => JSON.stringify(form.schedule[day]) !== JSON.stringify(original.schedule[day]))) {
    changes.schedule = form.schedule;
  }
  return changes;
}

export default function SettingsDr() {
  const [doctor, setDoctor] = useState(() => getStoredDoctorProfile() || normalizeDoctorProfile());
  const [form, setForm] = useState(() => profileToForm(getStoredDoctorProfile() || {}));
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingLeaves, setIsLoadingLeaves] = useState(true);
  const [leaveLoadError, setLeaveLoadError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const syncLeaveData = useCallback((leaveData, baseDoctor) => {
    const synced = mergeProfileData(baseDoctor, {
      leave_dates: leaveData.leave_dates ?? baseDoctor.leaveDates,
      leave_slots: leaveData.leave_slots ?? baseDoctor.leaveSlots,
      schedule: leaveData.schedule ?? baseDoctor.schedule,
    });
    setDoctor(synced);
    return synced;
  }, []);

  useEffect(() => {
    let active = true;

    Promise.allSettled([getDoctorProfile(), getDoctorLeaves()]).then(([profileResult, leaveResult]) => {
      if (!active) return;

      let currentDoctor = getStoredDoctorProfile() || normalizeDoctorProfile();

      if (profileResult.status === "fulfilled") {
        currentDoctor = mergeProfileData(currentDoctor, profileFromResponse(profileResult.value));
        setDoctor(currentDoctor);
        setForm(profileToForm(currentDoctor));
      } else {
        setError(profileResult.reason?.message || "Unable to load your doctor profile.");
      }

      if (leaveResult.status === "fulfilled") {
        const synced = syncLeaveData(leaveResult.value, currentDoctor);
        setForm(profileToForm(synced));
        setLeaveLoadError("");
      } else {
        setLeaveLoadError(leaveResult.reason?.message || "Unable to load leave schedule.");
      }

      setIsLoading(false);
      setIsLoadingLeaves(false);
    });

    return () => {
      active = false;
    };
  }, [syncLeaveData]);

  const refreshLeaves = useCallback(async () => {
    setIsLoadingLeaves(true);
    setLeaveLoadError("");
    try {
      const leaveData = await getDoctorLeaves();
      const synced = syncLeaveData(leaveData, getStoredDoctorProfile() || doctor);
      if (!isEditing) setForm(profileToForm(synced));
    } catch (requestError) {
      setLeaveLoadError(requestError?.message || "Unable to load leave schedule.");
    } finally {
      setIsLoadingLeaves(false);
    }
  }, [doctor, isEditing, syncLeaveData]);

  function handleLeavesUpdated(leaveData) {
    syncLeaveData(leaveData, getStoredDoctorProfile() || doctor);
  }

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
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
    const changes = buildProfileChanges(doctor, form);
    const issue = changes.schedule && scheduleError(changes.schedule);
    if (issue) {
      setError(issue);
      return;
    }
    if (Object.keys(changes).length === 0) {
      setIsEditing(false);
      setStatus("No profile changes to save.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await updateDoctorProfile(changes);
      const serverProfile = profileFromResponse(response);
      const mergedIncoming = serverProfile && typeof serverProfile === "object"
        ? { ...changes, ...serverProfile }
        : changes;
      const updatedDoctor = mergeProfileData(doctor, mergedIncoming);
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
          const updatedDoctor = mergeProfileData(doctor, savedProfile);
          setDoctor(updatedDoctor);
          setForm(profileToForm(updatedDoctor));
        } else {
          const updatedDoctor = mergeProfileData(doctor, { ...changes, verified: false });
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
      const verifiedDoctor = mergeProfileData(doctor, { verified: true });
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

  const totalActiveLeaves = doctor.leaveDates.length + doctor.leaveSlots.length;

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

        <section className="doctor-portal-container doctor-portal-section">
          <div className="doc-settings-card">
            <div className="settings-profile-header settings-profile-header-split">
              <div className="settings-profile-identity">
                <div className="doctor-chip-avatar" style={{ width: "64px", height: "64px", fontSize: "1.5rem" }}>
                  {doctor.name ? doctor.name.replace(/^Dr\.\s*/i, "").trim()[0]?.toUpperCase() || "D" : "D"}
                </div>
                <div>
                  <h2 className="settings-header-name">{doctor.name || "Doctor Profile"}</h2>
                  <p className="settings-header-role">{[doctor.specialty || "Medical Practitioner", doctor.qualifications].filter(Boolean).join(" · ")}</p>
                  <span className="settings-header-ref">Clinic Ref: {doctor.bookingNumber || "Assigned by server"}</span>
                </div>
              </div>

              <div className="settings-header-actions">
                {!needsEmailVerification && !isEditing && (
                  <button
                    type="button"
                    className="btn-jump-leave"
                    onClick={() => { setError(""); setStatus(""); setIsEditing(true); }}
                    disabled={isLoading}
                  >
                    <span>Edit Settings</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn-jump-leave"
                  onClick={() => { setError(""); setStatus(""); setIsPasswordModalOpen(true); }}
                >
                  <span className="btn-inline-content">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>Update Password</span>
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-jump-leave"
                  onClick={() => document.getElementById("leave-management")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                >
                  <span>Manage Leaves</span>
                  <span className="jump-leave-badge">{totalActiveLeaves}</span>
                </button>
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
                    <input id="doctor-qualifications" type="text" value={form.qualifications} onChange={(event) => setField("qualifications", event.target.value)} readOnly={!isEditing} placeholder={isEditing ? "Enter qualifications" : undefined} />
                  </div>
                  <div className="settings-group">
                    <label htmlFor="doctor-specialty">Specialty / Department</label>
                    <input id="doctor-specialty" type="text" maxLength={120} value={form.specialty} onChange={(event) => setField("specialty", event.target.value)} readOnly={!isEditing} placeholder={isEditing ? "Enter specialty" : undefined} />
                  </div>
                </div>

                <WeeklySchedule
                  key={isEditing ? "edit" : "view"}
                  schedule={form.schedule}
                  readOnly={!isEditing}
                  disabled={isSaving}
                  onChange={(schedule) => setField("schedule", schedule)}
                />

                <div className="settings-action-row">
                  {isEditing ? (
                    <>
                      <button type="submit" className="btn-settings-save" disabled={isSaving || isLoading}>
                        {isSaving ? "Saving…" : "Save Settings"}
                      </button>
                      <button type="button" className="btn-settings-edit" onClick={handleCancel} disabled={isSaving}>Cancel</button>
                    </>
                  ) : (
                    <button type="button" className="btn-settings-save" onClick={() => { setError(""); setStatus(""); setIsEditing(true); }} disabled={isLoading}>
                      Edit Clinic Settings
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          <DoctorLeaveManager
            leaveDates={doctor.leaveDates}
            leaveSlots={doctor.leaveSlots}
            schedule={doctor.schedule}
            isLoading={isLoadingLeaves}
            loadError={leaveLoadError}
            onRefreshLeaves={refreshLeaves}
            onLeavesUpdated={handleLeavesUpdated}
          />
        </section>
      </main>

      {isPasswordModalOpen && (
        <UpdatePasswordModal
          onClose={() => setIsPasswordModalOpen(false)}
          onSuccess={(message) => {
            setError("");
            setStatus(message);
          }}
        />
      )}
    </div>
  );
}
