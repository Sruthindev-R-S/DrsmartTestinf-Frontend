import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { bookingsStorageKey } from "../../User/data/profiles";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import {
  formatPlanName,
  formatSubscriptionDate,
  getSubscriptionStatusMeta,
  isSubscriptionPending,
  normalizeSubscriptionOverview,
} from "../data/doctorSubscription";
import { findBookingsByDoctorId, getDoctorSubscription } from "../../api";
import Sidebar from "../components/Sidebar";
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
  const navigate = useNavigate();
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", specialty: "General Medicine", bookingNumber: "" });
  const [selectedDate, setSelectedDate] = useState("all");
  const [selectedSession, setSelectedSession] = useState("all");
  const [subscriptionOverview, setSubscriptionOverview] = useState(null);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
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

      getDoctorSubscription()
        .then((data) => {
          setSubscriptionOverview(normalizeSubscriptionOverview(data));
        })
        .catch(() => {
          setSubscriptionOverview(null);
        })
        .finally(() => {
          setSubscriptionChecked(true);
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

  const subscriptionStatusMeta = getSubscriptionStatusMeta(subscriptionOverview);
  const subscriptionPending = isSubscriptionPending(subscriptionOverview);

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
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container doctor-portal-section bookings-dashboard">
          {subscriptionChecked && (
            <div
              className={`dashboard-sub-banner ${
                subscriptionOverview?.active ? "active" : subscriptionPending ? "pending" : ""
              }`}
              role="region"
              aria-label="Clinic subscription status"
            >
              <div className="dashboard-sub-info">
                <div className="dashboard-sub-title-row">
                  <h2 className="dashboard-sub-title">
                    {subscriptionOverview?.active
                      ? `${formatPlanName(subscriptionOverview.subscriptionPlan)} Clinic Subscription`
                      : subscriptionPending
                      ? `${formatPlanName(subscriptionOverview?.subscriptionPlan)} Subscription Checkout Pending`
                      : "Activate Clinic Subscription"}
                  </h2>
                  <span className={`sub-status-pill ${subscriptionStatusMeta.tone}`}>
                    <span className="sub-status-dot" aria-hidden="true" />
                    {subscriptionStatusMeta.label}
                  </span>
                </div>
                <p className="dashboard-sub-desc">
                  {subscriptionOverview?.active
                    ? subscriptionOverview.currentSubscription?.cancelAtCycleEnd
                      ? `Scheduled to end on ${formatSubscriptionDate(subscriptionOverview.subscriptionExpiresAt)}.`
                      : `Active through ${formatSubscriptionDate(subscriptionOverview.subscriptionExpiresAt)}.`
                    : subscriptionPending
                    ? "Complete your Razorpay payment or manage the pending checkout on the Subscription page."
                    : "Choose Monthly (₹699/month) or Yearly (₹8,099/year) via Razorpay to keep your clinic portal active."}
                </p>
              </div>

              <div className="dashboard-sub-actions">
                {!subscriptionOverview ? (
                  <button
                    type="button"
                    className="btn-jump-leave"
                    onClick={() => navigate("/Dr/subscription")}
                  >
                    View Plans
                  </button>
                ) : subscriptionOverview.active || subscriptionPending ? (
                  <button
                    type="button"
                    className={subscriptionPending ? "btn-settings-save" : "btn-jump-leave"}
                    onClick={() => navigate("/Dr/subscription")}
                  >
                    {subscriptionPending ? "Complete Payment" : "Manage Subscription"}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-jump-leave"
                      onClick={() => navigate("/Dr/subscription?plan=monthly")}
                    >
                      Monthly · ₹699
                    </button>
                    <button
                      type="button"
                      className="btn-settings-save"
                      onClick={() => navigate("/Dr/subscription?plan=yearly")}
                    >
                      Yearly · ₹8,099
                    </button>
                  </>
                )}
              </div>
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
    </div>
  );
}
