import { useState } from "react";
import { useDoctorBookings } from "../data/useDoctorBookings";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import Sidebar from "../components/Sidebar";
import "../styles/DoctorPortal.css";

import { sessionOptions } from "../data/doctorSchedule";
import { formatDateDisplay } from "../../utils/dateFormat";
function getBookingDate(booking) {
  return booking.booking_date || booking.bookingDate || "";
}

function getBookingTime(booking) {
  return booking.session || booking.booking_time || booking.time || booking.slot_time || "Unscheduled";
}

export default function Dashboard() {
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", specialty: "", bookingNumber: "" });
  const [selectedDate, setSelectedDate] = useState("all");
  const [selectedSession, setSelectedSession] = useState("all");
  const bookings = useDoctorBookings(doctor);

  const dateOptions = [...new Set(bookings.map(getBookingDate).filter(Boolean))].sort().reverse();
  const sessions = sessionOptions(
    doctor.schedule,
    selectedDate,
    bookings.filter((booking) => selectedDate === "all" || getBookingDate(booking) === selectedDate)
      .map(getBookingTime).filter((time) => time !== "Unscheduled")
  );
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
                    onChange={(event) => {
                      setSelectedDate(event.target.value);
                      setSelectedSession("all");
                    }}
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
                    {sessions.map((session) => (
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
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container doctor-portal-section bookings-dashboard">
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
    </div>
  );
}
