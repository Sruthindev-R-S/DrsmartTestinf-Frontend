import { useState } from "react";
import Sidebar from "../components/Sidebar";
import { getStoredDoctorProfile, saveDoctorProfile } from "../data/doctorProfile";
import "../styles/DoctorPortal.css";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function SettingsDr() {
  const [doctor, setDoctor] = useState(() => getStoredDoctorProfile() || {
    name: "",
    specialty: "",
    qualifications: "",
    email: "",
    phoneNumber: "",
    bookingNumber: "",
    sessionTimes: [],
    leaveDates: [],
    workingDays: [],
  });

  const [isEditing, setIsEditing] = useState(false);
  const [qualifications, setQualifications] = useState(doctor.qualifications || "");
  const [sessionTimes, setSessionTimes] = useState(doctor.sessionTimes?.length ? doctor.sessionTimes : ["10:00 AM - 02:00 PM"]);
  const [leaveDates, setLeaveDates] = useState(doctor.leaveDates?.length ? doctor.leaveDates : [""]);
  const [workingDays, setWorkingDays] = useState(doctor.workingDays || []);
  const [saveSuccess, setSaveSuccess] = useState(false);

  function updateSessionTime(index, value) {
    setSessionTimes((currentTimes) =>
      currentTimes.map((time, timeIndex) => (timeIndex === index ? value : time))
    );
  }

  function addSessionTime() {
    setSessionTimes((currentTimes) => [...currentTimes, ""]);
  }

  function removeSessionTime(index) {
    setSessionTimes((currentTimes) => currentTimes.filter((_, timeIndex) => timeIndex !== index));
  }

  function handleCancel() {
    setIsEditing(false);
    setQualifications(doctor.qualifications || "");
    setSessionTimes(doctor.sessionTimes?.length ? doctor.sessionTimes : ["10:00 AM - 02:00 PM"]);
    setLeaveDates(doctor.leaveDates?.length ? doctor.leaveDates : [""]);
    setWorkingDays(doctor.workingDays || []);
    setSaveSuccess(false);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const updatedDoctor = saveDoctorProfile({
      ...doctor,
      qualifications,
      sessionTimes: sessionTimes.filter((t) => t.trim().length > 0),
      leaveDates: leaveDates.filter(Boolean),
      workingDays,
    });
    setDoctor(updatedDoctor);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  }

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Noble Edge · Clinic Configuration</div>
                <h1 className="doctor-page-title">
                  Doctor & <span className="doctor-title-highlight">Clinic Settings</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Configure doctor credentials, consultation timing slots, scheduled leaves, and weekly availability.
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
                <span className="settings-header-ref">Clinic Ref: {doctor.bookingNumber || (doctor.id ? `DR-${String(doctor.id).padStart(5, "0")}` : "DR-CLINIC")}</span>
              </div>
            </div>

            {saveSuccess && (
              <div
                style={{
                  backgroundColor: "#e6f3ec",
                  color: "#1b4d3e",
                  border: "1px solid #c2e2d3",
                  borderRadius: "10px",
                  padding: "12px 18px",
                  marginBottom: "24px",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                }}
              >
                ✓ Clinic profile and availability settings saved successfully.
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="settings-fields-grid">
                <div className="settings-group">
                  <label htmlFor="doctor-name">Doctor Name</label>
                  <input id="doctor-name" type="text" value={doctor.name} readOnly />
                </div>

                <div className="settings-group">
                  <label htmlFor="doctor-id">Doctor Booking Reference</label>
                  <input id="doctor-id" type="text" value={doctor.bookingNumber || (doctor.id ? `DR-${String(doctor.id).padStart(5, "0")}` : "")} readOnly />
                </div>

                <div className="settings-group">
                  <label htmlFor="doctor-qualifications">Professional Qualifications</label>
                  <input
                    id="doctor-qualifications"
                    type="text"
                    value={qualifications}
                    onChange={(event) => setQualifications(event.target.value)}
                    readOnly={!isEditing}
                    placeholder="e.g. MBBS, MD (General Medicine)"
                    required
                  />
                </div>

                <div className="settings-group">
                  <label htmlFor="doctor-specialty">Specialty / Department</label>
                  <input id="doctor-specialty" type="text" value={doctor.specialty || "General Medicine"} readOnly />
                </div>

                <div className="settings-group">
                  <label htmlFor="doctor-email">Contact Email</label>
                  <input id="doctor-email" type="email" value={doctor.email} readOnly />
                </div>

                <div className="settings-group">
                  <label htmlFor="doctor-phone">Clinic Contact Phone</label>
                  <input id="doctor-phone" type="tel" value={doctor.phoneNumber} readOnly />
                </div>
              </div>

              <div className="settings-section-divider">
                <h3 className="settings-section-title">Consultation Session Slots</h3>
                <p className="settings-section-desc">
                  Define active booking windows for patients (e.g. 10:00 AM - 02:00 PM).
                </p>
              </div>

              <div className="slot-inputs-list">
                {sessionTimes.map((sessionTime, index) => (
                  <div className="slot-input-row" key={`session-time-${index}`}>
                    <input
                      id={`session-time-${index}`}
                      type="text"
                      placeholder="e.g. 10:00 AM - 02:00 PM"
                      value={sessionTime}
                      onChange={(event) => updateSessionTime(index, event.target.value.toUpperCase())}
                      readOnly={!isEditing}
                      required
                    />
                    {isEditing && sessionTimes.length > 1 && (
                      <button
                        className="btn-remove-slot"
                        type="button"
                        onClick={() => removeSessionTime(index)}
                        aria-label={`Remove slot ${index + 1}`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isEditing && (
                <button className="btn-add-slot" type="button" onClick={addSessionTime}>
                  + Add Session Slot
                </button>
              )}

              <div className="settings-section-divider">
                <h3 className="settings-section-title">Doctor Leave Dates</h3>
                <p className="settings-section-desc">
                  Select planned holidays or absence days. Booking will be blocked on these dates.
                </p>
              </div>

              <div className="slot-inputs-list">
                {leaveDates.map((leaveDate, index) => (
                  <div className="slot-input-row" key={`leave-date-${index}`}>
                    <input
                      id={`leave-date-${index}`}
                      type="date"
                      value={leaveDate}
                      onChange={(event) =>
                        setLeaveDates((currentDates) =>
                          currentDates.map((date, dateIndex) => (dateIndex === index ? event.target.value : date))
                        )
                      }
                      readOnly={!isEditing}
                    />
                    {isEditing && leaveDates.length > 1 && (
                      <button
                        className="btn-remove-slot"
                        type="button"
                        onClick={() =>
                          setLeaveDates((currentDates) =>
                            currentDates.filter((_, dateIndex) => dateIndex !== index)
                          )
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isEditing && (
                <button
                  className="btn-add-slot"
                  type="button"
                  onClick={() => setLeaveDates((currentDates) => [...currentDates, ""])}
                >
                  + Add Leave Date
                </button>
              )}

              <div className="settings-section-divider">
                <h3 className="settings-section-title">Weekly Clinic Days</h3>
                <p className="settings-section-desc">
                  Check the recurring days this clinic holds regular consultations.
                </p>
              </div>

              <div className="weekdays-toggle-grid">
                {weekdays.map((day) => {
                  const isChecked = workingDays.includes(day);
                  return (
                    <label
                      key={day}
                      className={`weekday-pill-check ${isChecked ? "checked" : ""}`}
                    >
                      <input
                        type="checkbox"
                        value={day}
                        checked={isChecked}
                        onChange={(event) =>
                          setWorkingDays((currentDays) =>
                            event.target.checked
                              ? [...currentDays, day]
                              : currentDays.filter((d) => d !== day)
                          )
                        }
                        disabled={!isEditing}
                      />
                      <span>{day}</span>
                    </label>
                  );
                })}
              </div>

              <div className="settings-action-row">
                {isEditing ? (
                  <>
                    <button type="submit" className="btn-settings-save">
                      Save Settings
                    </button>
                    <button type="button" className="btn-settings-edit" onClick={handleCancel}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-settings-save"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit Clinic Settings
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
