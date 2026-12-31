import Icon from "../../components/Icon";
import { useState } from "react";
import { useDoctorBookings } from "../../hooks/useDoctorBookings";
import { getStoredDoctorProfile } from "../../data/doctor/doctorProfile";
import Sidebar from "../../components/doctor/Sidebar";
import { sessionOptions } from "../../data/doctor/doctorSchedule";
import { formatDateDisplay, getTodayIsoDate } from "../../utils/dateFormat";
import { toPatient } from "../../data/doctor/queue";

import "../../styles/doctor/Portal.css";
import "../../styles/doctor/Queue.css";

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
  const currentPatient = activeCallingPatient || nextUncalledPatient;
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
        <header className="doctor-header-row">
          <div>
            <h1 className="doctor-page-title">Patient queue</h1>
            <p className="doctor-page-subtitle">Call patients and track consultations for each session.</p>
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
        </header>

        <section className="doctor-portal-section">
          <div className="queue-live-banner">
            <div className="queue-current" aria-live="polite">
              <Icon name={activeCallingPatient ? "stethoscope" : "clock"} size={30} />
              <div>
                <p>{activeCallingPatient ? "Now calling" : nextUncalledPatient ? "Next in line" : "Patient queue"}</p>
                <h2>{currentPatient ? `${currentPatient.token} · ${currentPatient.name}`
                  : visiblePatients.length ? "Session complete" : "No patients waiting"}</h2>
              </div>
            </div>
            {activeCallingPatient ? (
              <div className="queue-actions">
                <button className="btn" onClick={() => setStatus(activeCallingPatient.key, undefined)}>Wait</button>
                <button className="btn" onClick={finishCurrentCalling}>
                  {nextUncalledPatient ? "Complete & next" : "Complete"} <Icon name="arrow" size={18} />
                </button>
              </div>
            ) : nextUncalledPatient && (
              <button className="btn" onClick={() => setStatus(nextUncalledPatient.key, "calling")}>
                Call token {nextUncalledPatient.token} <Icon name="arrow" size={18} />
              </button>
            )}
          </div>
          <div className="doc-panel">
            <div className="queue-progress" role="status">
              <span><strong>{calledCount} of {visiblePatients.length}</strong> consulted</span>
              <progress aria-label="Consultations completed" value={calledCount} max={visiblePatients.length || 1} />
              <span>{visiblePatients.length - calledCount - Number(Boolean(activeCallingPatient))} waiting</span>
            </div>
            <div className="bookings-table-wrap">
              <table className="bookings-table">
                <thead>
                  <tr><th>Token</th><th>Patient</th><th>Status</th><th className="queue-action-cell">Action</th></tr>
                </thead>
                <tbody>
                  {visiblePatients.map((patient) => {
                    const state = patientStates[patient.key];
                    return (
                      <tr key={patient.key}>
                        <td data-label="Token"><span className="doc-token-badge">{patient.token}</span></td>
                        <td data-label="Patient"><strong>{patient.name}</strong></td>
                        <td data-label="Status">
                          <span className={`doc-status-chip ${state || "waiting"}`}>
                            {state === "called" ? "Consulted" : state === "calling" ? "Calling now" : "Waiting"}
                          </span>
                        </td>
                        <td data-label="Action" className="queue-action-cell">
                          {state === "called" ? "Done" : state === "calling" ? (
                            <div className="queue-actions">
                              <button className="btn" onClick={() => setStatus(patient.key, undefined)}>Wait</button>
                              <button className="btn btn-primary" onClick={() => setStatus(patient.key, "called")}>Done</button>
                            </div>
                          ) : (
                            <button className="btn" disabled={Boolean(activeCallingPatient)}
                              onClick={() => setStatus(patient.key, "calling")}>Call token <Icon name="arrow" size={16} /></button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {!visiblePatients.length && (
                    <tr><td colSpan="4" className="bookings-empty-state">No appointments for this session.</td></tr>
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
