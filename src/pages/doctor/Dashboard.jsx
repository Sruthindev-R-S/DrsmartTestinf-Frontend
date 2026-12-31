import { useState } from "react";
import { useDoctorBookings } from "../../hooks/useDoctorBookings";
import { getStoredDoctorProfile } from "../../data/doctor/doctorProfile";
import Sidebar from "../../components/doctor/Sidebar";
import { sessionOptions } from "../../data/doctor/doctorSchedule";
import { formatDateDisplay, getTodayIsoDate } from "../../utils/dateFormat";
import "../../styles/doctor/Portal.css";
import "../../styles/doctor/Dashboard.css";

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

  const today = getTodayIsoDate();
  const todayCount = bookings.filter((booking) => getBookingDate(booking) === today).length;
  const dateOptions = [...new Set(bookings.map(getBookingDate).filter(Boolean))].sort().reverse();
  const sessions = sessionOptions(
    doctor.schedule,
    selectedDate,
    bookings.filter((booking) => selectedDate === "all" || getBookingDate(booking) === selectedDate)
      .map(getBookingTime).filter((time) => time !== "Unscheduled")
  );
  const sessionOrder = new Map(sessions.map((session, index) => [session, index]));
  const rank = (booking) => sessionOrder.get(getBookingTime(booking)) ?? sessions.length;
  const filteredBookings = bookings.filter((booking) => {
    const matchesDate = selectedDate === "all" || getBookingDate(booking) === selectedDate;
    const matchesSession = selectedSession === "all" || getBookingTime(booking) === selectedSession;
    return matchesDate && matchesSession;
  }).sort((first, second) => {
    const dateOrder = getBookingDate(second).localeCompare(getBookingDate(first));
    return dateOrder || rank(first) - rank(second);
  });

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="clinic-welcome">
          <div>
            <h1 className="doctor-page-title">Welcome, {doctor.name || "Doctor"}</h1>
            <p>You have <strong>{todayCount} {todayCount === 1 ? "booking" : "bookings"}</strong> today.</p>
          </div>
        </header>

        <section className="doctor-portal-section">
          <article className="doc-panel">
            <div className="doc-panel-header">
              <h2 className="doc-panel-title">Patient bookings <small>{filteredBookings.length}</small></h2>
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
                    const status = typeof booking.status === "string" && booking.status ? booking.status : "Booked";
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
                      <td colSpan="5" className="bookings-empty-state">{bookings.length ? "No bookings match these filters." : "No appointments booked yet."}</td>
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
