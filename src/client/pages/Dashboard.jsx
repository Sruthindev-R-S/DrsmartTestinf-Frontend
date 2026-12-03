import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { bookingsStorageKey } from "../../User/data/profiles";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import { findBookingsByDoctorId } from "../../api";
import Sidebar from "../components/Sidebar";
import "../styles/DoctorPortal.css";

const sessionDetails = [
  { key: "morning", label: "9A - 12P", description: "Morning session" },
  { key: "afternoon", label: "3P - 5P", description: "Afternoon session" },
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

export default function Dashboard() {
  const navigate = useNavigate();
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", specialty: "General Medicine", bookingNumber: "" });
  const [selectedSession, setSelectedSession] = useState("morning");
  const [bookings, setBookings] = useState(() => {
    try {
      const savedBookings = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
      return Array.isArray(savedBookings)
        ? savedBookings.filter((booking) => !doctor.id || String(booking.doctorId) === String(doctor.id) || booking.doctorId === doctor.bookingNumber || String(booking.doctor_id) === String(doctor.id))
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (doctor?.id) {
      findBookingsByDoctorId(doctor.id)
        .then((data) => {
          const list = Array.isArray(data) ? data : data?.bookings || data?.data || [];
          if (Array.isArray(list)) {
            setBookings(list);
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
            setBookings([]);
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

  const sessionBookings = bookings.filter(
    (booking) => (booking.session || getSessionKey(booking.booking_time || booking.time || booking.slot_time)) === selectedSession
  );

  const displayedBookings = sessionBookings.slice(0, 4).map((booking) => ({
    token: booking.token_number ? `#${booking.token_number}` : (booking.token || `#${String(booking.id || "").slice(-4)}`),
    name: booking.profile?.name || booking.patient_name || booking.name || "Patient",
    time: booking.booking_time || booking.time || booking.slot_time || "10:00 AM",
    date: booking.bookingDate || booking.booking_date || "",
    status: String(booking.status).toLowerCase() === "arrived" ? "Arrived" : "Booked",
  }));

  const bookedCount = sessionBookings.length;
  const arrivedCount = sessionBookings.filter((booking) => String(booking.status).toLowerCase() === "arrived").length;
  const arrivalRate = bookedCount ? Math.round((arrivedCount / bookedCount) * 100) : 0;
  const averagePatients = Math.max(1, Math.round(bookedCount / 3));
  const selectedSessionDetails = sessionDetails.find((session) => session.key === selectedSession) || sessionDetails[0];

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Noble Edge · Clinic Portal</div>
                <h1 className="doctor-page-title">
                  Good day, <span className="doctor-title-highlight">{(doctor.name || "Doctor").replace(/^Dr\.\s*/i, "Dr. ")}</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Track today&apos;s patient arrivals, consultation schedules, and queue flow in real time.
                </p>
              </div>

              <div className="doctor-controls-box">
                <label className="session-picker-pill">
                  <span>Session</span>
                  <select
                    value={selectedSession}
                    onChange={(event) => setSelectedSession(event.target.value)}
                    aria-label="Select clinic session"
                  >
                    {sessionDetails.map((session) => (
                      <option value={session.key} key={session.key}>
                        {session.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="doctor-verified-chip">
                  <div className="doctor-chip-avatar">
                    {doctor.name ? doctor.name.replace(/^Dr\.\s*/i, "").trim()[0]?.toUpperCase() || "D" : "D"}
                  </div>
                  <div className="doctor-chip-text">
                    <span className="doctor-chip-name">{doctor.name || "Doctor"}</span>
                    <span className="doctor-chip-meta">{doctor.specialty || "Clinic"} {doctor.bookingNumber ? `· ${doctor.bookingNumber}` : ""}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container" style={{ padding: "32px 24px 60px" }}>
          <div className="doc-stats-grid" aria-label="Today's analytics">
            <article className="doc-stat-card primary">
              <span className="doc-stat-title">Patients Booked</span>
              <strong className="doc-stat-num">{bookedCount}</strong>
              <span className="doc-stat-note">{selectedSessionDetails.label} session total</span>
            </article>

            <article className="doc-stat-card">
              <span className="doc-stat-title">Patients Arrived</span>
              <strong className="doc-stat-num">{arrivedCount}</strong>
              <span className="doc-stat-note positive">{arrivalRate}% arrival rate</span>
            </article>

            <article className="doc-stat-card">
              <span className="doc-stat-title">Estimated Flow</span>
              <strong className="doc-stat-num">{averagePatients}</strong>
              <span className="doc-stat-note">Patients per consulting hour</span>
            </article>
          </div>

          <div className="doc-panels-grid">
            <article className="doc-panel">
              <div className="doc-panel-header">
                <div>
                  <h2 className="doc-panel-title">Arrival Flow</h2>
                </div>
                <span style={{ fontSize: "0.82rem", color: "#64748b", fontWeight: 700 }}>
                  {selectedSessionDetails.label}
                </span>
              </div>

              <div className="arrival-flow-container">
                <div
                  className="circular-gauge-wrap"
                  style={{ "--arrival-pct": `${arrivalRate}%` }}
                  aria-label={`${arrivalRate}% arrived`}
                >
                  <div className="circular-gauge-inner">
                    <span className="gauge-pct">{arrivalRate}%</span>
                    <span className="gauge-sub">Checked In</span>
                  </div>
                </div>

                <div className="flow-legend-list">
                  <div className="legend-item">
                    <span className="legend-bullet booked" />
                    <span>Total Booked</span>
                    <strong>{bookedCount}</strong>
                  </div>
                  <div className="legend-item">
                    <span className="legend-bullet arrived" />
                    <span>Patients Arrived</span>
                    <strong>{arrivedCount}</strong>
                  </div>
                  <p className="flow-note">
                    {Math.max(0, bookedCount - arrivedCount)} patients are still expected for this session.
                  </p>
                </div>
              </div>
            </article>

            <article className="doc-panel">
              <div className="doc-panel-header">
                <h2 className="doc-panel-title">Upcoming in Session</h2>
                <button
                  className="btn-panel-action"
                  type="button"
                  onClick={() => navigate("/Dr/queue")}
                >
                  Manage Queue →
                </button>
              </div>

              <div className="recent-bookings-list">
                {displayedBookings.length > 0 ? (
                  displayedBookings.map((booking) => (
                    <div className="doc-booking-item" key={booking.token}>
                      <span className="doc-token-badge">{booking.token}</span>
                      <div className="doc-patient-info">
                        <strong className="doc-patient-name">{booking.name}</strong>
                        <span className="doc-patient-time">
                          {booking.date ? `${booking.date} · ` : ""}{booking.time}
                        </span>
                      </div>
                      <span className={`doc-status-chip ${booking.status.toLowerCase()}`}>
                        {booking.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p style={{ color: "#64748b", fontSize: "0.9rem", textAlign: "center", padding: "20px 0" }}>
                    No bookings found for this session.
                  </p>
                )}
              </div>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}