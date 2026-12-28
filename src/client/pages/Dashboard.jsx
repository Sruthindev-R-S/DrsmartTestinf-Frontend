import { useState, useEffect } from "react";
import { bookingsStorageKey } from "../../User/data/profiles";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import { findBookingsByDoctorId } from "../../api";
import Sidebar from "../components/Sidebar";
import UpdatePasswordModal from "../components/UpdatePasswordModal";
import "../styles/DoctorPortal.css";

import { formatDateDisplay } from "../../utils/dateFormat";
function getBookingDate(booking) {
  return booking.booking_date || booking.bookingDate || "";
}

function getBookingTime(booking) {
  return booking.session || booking.booking_time || booking.time || booking.slot_time || "Unscheduled";
}

function getSessionOptions(doctor, bookings) {
  const configuredSessions = doctor.sessionTimes || [];
  const bookingSessions = bookings.map(getBookingTime).filter((time) => time !== "Unscheduled");
  return [...new Set([...configuredSessions, ...bookingSessions])];
}

export default function Dashboard() {
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", specialty: "", bookingNumber: "" });
  const [selectedDate, setSelectedDate] = useState("all");
  const [selectedSession, setSelectedSession] = useState("all");
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordSuccessBanner, setPasswordSuccessBanner] = useState("");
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
      findBookingsByDoctorId()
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

  const dateOptions = [...new Set(bookings.map(getBookingDate).filter(Boolean))].sort().reverse();
  const sessionOptions = getSessionOptions(doctor, bookings);
  const filteredBookings = bookings.filter((booking) => {
    const matchesDate = selectedDate === "all" || getBookingDate(booking) === selectedDate;
    const matchesSession = selectedSession === "all" || getBookingTime(booking) === selectedSession;
    return matchesDate && matchesSession;
  }).sort((first, second) => {
    const dateOrder = getBookingDate(second).localeCompare(getBookingDate(first));
    return dateOrder || String(getBookingTime(first)).localeCompare(String(getBookingTime(second)));
  });

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Dr Smart · Clinic Portal</div>
                <h1 className="doctor-page-title">
                  Good day, <span className="doctor-title-highlight">{(doctor.name || "Doctor").replace(/^Dr\.\s*/i, "Dr. ")}</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Review patient bookings by appointment date and consultation session.
                </p>
              </div>

              <div className="doctor-controls-box">
                <label className="session-picker-pill">
                  <span>Date</span>
                  <select
                    value={selectedDate}
                    onChange={(event) => setSelectedDate(event.target.value)}
                    aria-label="Filter bookings by date"
                  >
                    <option value="all">All dates</option>
                    {dateOptions.map((date) => (
                      <option value={date} key={date}>{formatDateDisplay(date)}</option>
                    ))}
                  </select>
                </label>

                <label className="session-picker-pill">
                  <span>Session</span>
                  <select
                    value={selectedSession}
                    onChange={(event) => setSelectedSession(event.target.value)}
                    aria-label="Filter bookings by session time"
                  >
                    <option value="all">All sessions</option>
                    {sessionOptions.map((session) => (
                      <option value={session} key={session}>{session}</option>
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

                <button
                  type="button"
                  className="btn-jump-leave btn-dashboard-password"
                  onClick={() => {
                    setPasswordSuccessBanner("");
                    setIsPasswordModalOpen(true);
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>Update Password</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container doctor-portal-section bookings-dashboard">
          {passwordSuccessBanner && (
            <div className="dr-status-message success dashboard-alert-dismissible" role="status">
              <span>{passwordSuccessBanner}</span>
              <button
                type="button"
                className="dashboard-alert-close"
                onClick={() => setPasswordSuccessBanner("")}
                aria-label="Dismiss notification"
              >
                &times;
              </button>
            </div>
          )}

          <article className="doc-panel bookings-panel">
            <div className="doc-panel-header">
              <div>
                <h2 className="doc-panel-title">Patient Bookings</h2>
                <p className="bookings-result-count">{filteredBookings.length} bookings</p>
              </div>
            </div>

            <div className="bookings-table-wrap">
              <table className="bookings-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient</th>
                    <th>Appointment Date</th>
                    <th>Session Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((booking, index) => {
                    const token = booking.token_number ?? booking.token ?? `#${index + 1}`;
                    const status = String(booking.status || "Booked");
                    return (
                      <tr key={booking.id || `${token}-${getBookingDate(booking)}-${index}`}>
                        <td data-label="Token"><span className="doc-token-badge">{String(token).startsWith("#") ? token : `#${token}`}</span></td>
                        <td data-label="Patient">
                          <div>
                            <strong>{booking.profile?.name || booking.patient_name || booking.name || "Patient"}</strong>
                            <span className="bookings-patient-phone">{booking.patient_phone || booking.phone_number || ""}</span>
                          </div>
                        </td>
                        <td data-label="Appointment Date">{formatDateDisplay(getBookingDate(booking)) || "Date not set"}</td>
                        <td data-label="Session Time">{getBookingTime(booking)}</td>
                        <td data-label="Status"><span className={`doc-status-chip ${status.toLowerCase() === "arrived" ? "arrived" : "booked"}`}>{status}</span></td>
                      </tr>
                    );
                  })}
                  {filteredBookings.length === 0 && (
                    <tr>
                      <td colSpan="5" className="bookings-empty-state">No bookings match these filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </main>

      {isPasswordModalOpen && (
        <UpdatePasswordModal
          onClose={() => setIsPasswordModalOpen(false)}
          onSuccess={(message) => setPasswordSuccessBanner(message)}
        />
      )}
    </div>
  );
}
