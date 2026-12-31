import { useState } from "react";
import { useDoctorBookings } from "../data/useDoctorBookings";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import Sidebar from "../components/Sidebar";
import "../styles/DoctorPortal.css";

import { sessionOptions } from "../data/doctorSchedule";
import { formatDateDisplay, getTodayIsoDate } from "../../utils/dateFormat";
import { toPatient } from "../data/queue";

export default function QueuePage() {
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", bookingNumber: "" });
  const [patientStates, setPatientStates] = useState({});
  const today = getTodayIsoDate();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedSession, setSelectedSession] = useState("");
  const bookings = useDoctorBookings(doctor);
  const patients = bookings.map(toPatient);
  const dates = [...new Set([today, ...patients.map((patient) => patient.date)])].sort();
  const dailyPatients = patients.filter((patient) => patient.date === selectedDate);
  const sessions = sessionOptions(doctor.schedule, selectedDate, dailyPatients.map((patient) => patient.time));
  const currentSession = sessions.includes(selectedSession) ? selectedSession : sessions[0] ?? "";
  const visiblePatients = dailyPatients.filter((patient) => patient.time === currentSession);
  const activeCallingPatient = visiblePatients.find((patient) => patientStates[patient.key] === "calling");
  const nextUncalledPatient = visiblePatients.find((patient) => !patientStates[patient.key]);
  const calledCount = visiblePatients.filter((patient) => patientStates[patient.key] === "called").length;

  function setStatus(key, status) {
    setPatientStates((states) => ({ ...states, [key]: status }));
  }

  function finishCurrentCalling() {
    setStatus(activeCallingPatient.key, "called");
    if (nextUncalledPatient) setStatus(nextUncalledPatient.key, "calling");
  }

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Dr Smart · Queue System</div>
                <h1 className="doctor-page-title">
                  Live <span className="doctor-title-highlight">Queue Manager</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Call patients in consultation order, monitor arrival statuses, and manage session progress.
                </p>
              </div>

              <div className="doctor-controls-box">
                <label className="session-picker-pill">
                  <span>Date</span>
                  <select value={selectedDate} aria-label="Select queue date" onChange={(event) => {
                    setSelectedDate(event.target.value);
                    setSelectedSession("");
                  }}>
                    {dates.map((date) => (
                      <option key={date} value={date}>{date ? formatDateDisplay(date) : "Undated"}</option>
                    ))}
                  </select>
                </label>
                <label className="session-picker-pill">
                  <span>Session</span>
                  <select
                    value={currentSession}
                    disabled={!sessions.length}
                    onChange={(event) => setSelectedSession(event.target.value)}
                    aria-label="Select session"
                  >
                    {!sessions.length && <option value="">No sessions</option>}
                    {sessions.map((session) => (
                      <option value={session} key={session}>
                        {session}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container doctor-portal-section">
          <div className="queue-live-banner">
            {activeCallingPatient ? (
              <>
                <div className="banner-token-calling">
                  <div className="calling-pulsing-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                    </svg>
                  </div>
                  <div>
                    <p className="banner-token-title">Now Calling for Consultation</p>
                    <h2 className="banner-token-val">
                      {activeCallingPatient.token} · {activeCallingPatient.name}
                    </h2>
                  </div>
                </div>

                <div className="banner-action-buttons">
                  <button
                    type="button"
                    className="btn-queue-wait"
                    onClick={() => setStatus(activeCallingPatient.key, undefined)}
                  >
                    Hold / Wait
                  </button>
                  <button
                    type="button"
                    className="btn-queue-done"
                    onClick={finishCurrentCalling}
                  >
                    Complete & Next →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="banner-token-calling">
                  <div className="calling-pulsing-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div>
                    <p className="banner-token-title">Consultation Chamber Ready</p>
                    <h2 className="banner-token-val">
                      {nextUncalledPatient
                        ? `Next in line: ${nextUncalledPatient.token} (${nextUncalledPatient.name})`
                        : "All patients for this session completed"}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-call-next-hero"
                  onClick={() => setStatus(nextUncalledPatient.key, "calling")}
                  disabled={!nextUncalledPatient}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                  <span>
                    {nextUncalledPatient ? `Call Token ${nextUncalledPatient.token}` : "Session Complete"}
                  </span>
                </button>
              </>
            )}
          </div>

          <div className="queue-progress-bar-card" role="status">
            <span className="queue-progress-text">
              Consulted <strong>{calledCount}</strong> of <strong>{visiblePatients.length}</strong> patients
            </span>
            <span style={{ fontSize: "0.84rem", color: "#64748b", fontWeight: 700 }}>
              {Math.max(0, visiblePatients.length - calledCount)} waiting in queue
            </span>
          </div>

          <div className="modern-queue-table-card">
            <div className="bookings-table-wrap">
            <table className="modern-queue-table">
              <thead>
                <tr>
                  <th style={{ width: "160px" }}>Token No.</th>
                  <th>Patient Name</th>
                  <th style={{ width: "200px" }}>Status</th>
                  <th style={{ width: "220px", textAlign: "right" }}>Queue Action</th>
                </tr>
              </thead>
              <tbody>
                {visiblePatients.map((patient) => {
                  const state = patientStates[patient.key];
                  return (
                    <tr key={patient.key}>
                      <td data-label="Token No.">
                        <span className="queue-token-pill">{patient.token}</span>
                      </td>
                      <td data-label="Patient Name">
                        <div>
                          <strong style={{ color: "inherit", fontWeight: 700 }}>{patient.name}</strong>
                          {patient.date && (
                            <span style={{ display: "block", fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                              Date: {formatDateDisplay(patient.date)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Status">
                        {state === "called" ? (
                          <span className="queue-called-badge">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Consulted
                          </span>
                        ) : state === "calling" ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#2e7d61", fontWeight: 800, fontSize: "0.85rem" }}>
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#2e7d61", display: "inline-block" }} />
                            Calling Now
                          </span>
                        ) : (
                          <span style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 600 }}>
                            Waiting
                          </span>
                        )}
                      </td>
                      <td data-label="Queue Action" className="queue-action-cell" style={{ textAlign: "right" }}>
                        {state === "called" ? (
                          <span style={{ fontSize: "0.82rem", color: "#94a3b8", fontWeight: 600 }}>Done</span>
                        ) : state === "calling" ? (
                          <div style={{ display: "inline-flex", gap: "8px" }}>
                            <button
                              type="button"
                              className="btn-remove-slot"
                              onClick={() => setStatus(patient.key, undefined)}
                              style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                            >
                              Wait
                            </button>
                            <button
                              type="button"
                              className="btn-table-call"
                              onClick={() => setStatus(patient.key, "called")}
                              style={{ padding: "6px 12px", fontSize: "0.8rem", backgroundColor: "#2e7d61", color: "#ffffff", borderColor: "#2e7d61" }}
                            >
                              Done ✓
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-table-call"
                            disabled={Boolean(activeCallingPatient)}
                            onClick={() => setStatus(patient.key, "calling")}
                          >
                            <span>Call token →</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visiblePatients.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ textAlign: "center", color: "#64748b", padding: "36px 20px" }}>
                      No patients registered for this session yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
