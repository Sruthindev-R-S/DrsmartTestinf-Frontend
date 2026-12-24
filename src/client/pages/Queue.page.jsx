import { useState, useEffect } from "react";
import { bookingsStorageKey } from "../../User/data/profiles";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import { findBookingsByDoctorId } from "../../api";
import Sidebar from "../components/Sidebar";
import "../styles/DoctorPortal.css";

import { formatDateDisplay } from "../../utils/dateFormat";
const sessions = [
  { key: "morning", label: "9A - 12P" },
  { key: "afternoon", label: "3P - 5P" },
];

function getSessionKey(time) {
  const normalizedTime = String(time || "").toUpperCase().replace(/\s/g, "");
  if (/^(0?9|10|11)(:\d{2})?A?M?[-–]/.test(normalizedTime)) {
    return "morning";
  }
  if (/^(0?3|0?4|15|16)(:\d{2})?P?M?[-–]/.test(normalizedTime)) {
    return "afternoon";
  }
  return "other";
}

export default function QueuePage() {
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", bookingNumber: "" });
  const [patientStates, setPatientStates] = useState({});
  const [nextCallToken, setNextCallToken] = useState(null);
  const [selectedSession, setSelectedSession] = useState("morning");

  const [patients, setPatients] = useState(() => {
    try {
      const savedBookings = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
      const doctorBookings = Array.isArray(savedBookings)
        ? savedBookings.filter((booking) => !doctor.id || String(booking.doctorId) === String(doctor.id) || booking.doctorId === doctor.bookingNumber || String(booking.doctor_id) === String(doctor.id))
        : [];
      return doctorBookings.map((booking, index) => ({
        token: booking.token_number ? `#${booking.token_number}` : (booking.token || `#${String(index + 1)}`),
        name: booking.profile?.name || booking.patient_name || booking.name || "Patient",
        session: booking.session || getSessionKey(booking.booking_time || booking.time || booking.slot_time),
        date: booking.bookingDate || booking.booking_date || "",
      }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (doctor?.id) {
      findBookingsByDoctorId()
        .then((data) => {
          const list = Array.isArray(data) ? data : data?.bookings || data?.data || [];
          if (Array.isArray(list)) {
            const mapped = list.map((booking, index) => ({
              token: booking.token_number ? `#${booking.token_number}` : (booking.token || `#${String(index + 1)}`),
              name: booking.profile?.name || booking.patient_name || booking.name || "Patient",
              session: booking.session || getSessionKey(booking.booking_time || booking.time || booking.slot_time),
              date: booking.bookingDate || booking.booking_date || "",
            }));
            setPatients(mapped);
            const currentSaved = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
            const existingOther = Array.isArray(currentSaved)
              ? currentSaved.filter(
                  (b) =>
                    String(b.doctor_id) !== String(doctor.id) &&
                    String(b.doctorId) !== String(doctor.id) &&
                    (!doctor.bookingNumber || (b.doctorId !== doctor.bookingNumber && b.booking_number !== doctor.bookingNumber))
                )
              : [];
            window.localStorage.setItem(bookingsStorageKey, JSON.stringify([...list, ...existingOther]));
          }
        })
        .catch((err) => {
          if (err?.status === 404) {
            setPatients([]);
            const currentSaved = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
            const existingOther = Array.isArray(currentSaved)
              ? currentSaved.filter(
                  (b) =>
                    String(b.doctor_id) !== String(doctor.id) &&
                    String(b.doctorId) !== String(doctor.id) &&
                    (!doctor.bookingNumber || (b.doctorId !== doctor.bookingNumber && b.booking_number !== doctor.bookingNumber))
                )
              : [];
            window.localStorage.setItem(bookingsStorageKey, JSON.stringify(existingOther));
          }
        });
    }
  }, [doctor?.id, doctor?.bookingNumber]);

  const visiblePatients = patients.filter((patient) => (patient.session || "morning") === selectedSession);

  function callPatient(token) {
    setPatientStates((currentStates) => ({ ...currentStates, [token]: "calling" }));
    setNextCallToken(token);
  }

  function waitForPatient(token) {
    setPatientStates((currentStates) => {
      const nextStates = { ...currentStates };
      delete nextStates[token];
      return nextStates;
    });
    if (nextCallToken === token) {
      setNextCallToken(null);
    }
  }

  function finishCall(token) {
    setPatientStates((currentStates) => ({ ...currentStates, [token]: "called" }));
    if (nextCallToken === token) {
      setNextCallToken(null);
    }
  }

  function callNextPatient() {
    const nextCandidate = visiblePatients.find((patient) => !patientStates[patient.token]);
    if (nextCandidate) {
      callPatient(nextCandidate.token);
    }
  }

  function finishCurrentCalling() {
    if (!nextCallToken) return;
    const updatedStates = { ...patientStates, [nextCallToken]: "called" };
    const followingPatient = visiblePatients.find(
      (patient) => patient.token !== nextCallToken && !updatedStates[patient.token]
    );

    if (followingPatient) {
      updatedStates[followingPatient.token] = "calling";
      setNextCallToken(followingPatient.token);
    } else {
      setNextCallToken(null);
    }
    setPatientStates(updatedStates);
  }

  function changeSession(event) {
    setSelectedSession(event.target.value);
    setNextCallToken(null);
  }

  const calledCount = visiblePatients.filter((patient) => patientStates[patient.token] === "called").length;
  const activeCallingToken = nextCallToken && patientStates[nextCallToken] === "calling"
    ? nextCallToken
    : visiblePatients.find((p) => patientStates[p.token] === "calling")?.token;

  const activeCallingPatient = visiblePatients.find((p) => p.token === activeCallingToken);
  const nextUncalledPatient = visiblePatients.find((patient) => !patientStates[patient.token]);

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
                  <span>Session</span>
                  <select
                    value={selectedSession}
                    onChange={changeSession}
                    aria-label="Select session"
                  >
                    {sessions.map((session) => (
                      <option value={session.key} key={session.key}>
                        {session.label}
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
                    onClick={() => waitForPatient(activeCallingPatient.token)}
                  >
                    Hold / Wait
                  </button>
                  <button
                    type="button"
                    className="btn-queue-done"
                    onClick={() => {
                      if (nextCallToken === activeCallingPatient.token) {
                        finishCurrentCalling();
                      } else {
                        finishCall(activeCallingPatient.token);
                      }
                    }}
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
                  onClick={callNextPatient}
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
                  const state = patientStates[patient.token];
                  return (
                    <tr key={patient.token}>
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
                              onClick={() => waitForPatient(patient.token)}
                              style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                            >
                              Wait
                            </button>
                            <button
                              type="button"
                              className="btn-table-call"
                              onClick={() => finishCall(patient.token)}
                              style={{ padding: "6px 12px", fontSize: "0.8rem", backgroundColor: "#2e7d61", color: "#ffffff", borderColor: "#2e7d61" }}
                            >
                              Done ✓
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-table-call"
                            onClick={() => callPatient(patient.token)}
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
