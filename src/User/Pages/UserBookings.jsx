import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserSidebar from "../Components/UserSidebar";
import { bookingsStorageKey, userProfileStorageKey } from "../data/profiles";
import { findBookingsByPhone } from "../../api";
import "./UserPortal.css";

import { formatDateDisplay } from "../../utils/dateFormat";
export default function UserBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(() => {
    const savedBookings = window.localStorage.getItem(bookingsStorageKey);
    if (savedBookings) {
      try {
        const parsed = JSON.parse(savedBookings);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        window.localStorage.removeItem(bookingsStorageKey);
      }
    }
    return [];
  });
  const [checkedInIds, setCheckedInIds] = useState({});

  useEffect(() => {
    let hasUserProfile = false;
    try {
      const storedAuth = window.localStorage.getItem(userProfileStorageKey);
      hasUserProfile = Boolean(storedAuth && JSON.parse(storedAuth)?.id);
    } catch {
      hasUserProfile = false;
    }

    if (hasUserProfile) {
      findBookingsByPhone()
        .then((data) => {
          const remoteList = Array.isArray(data)
            ? data
            : Array.isArray(data?.bookings)
            ? data.bookings
            : Array.isArray(data?.data)
            ? data.data
            : [];
          if (Array.isArray(remoteList)) {
            setBookings(remoteList);
            window.localStorage.setItem(bookingsStorageKey, JSON.stringify(remoteList));
          }
        })
        .catch((err) => {
          if (err?.status === 404) {
            setBookings([]);
            window.localStorage.setItem(bookingsStorageKey, JSON.stringify([]));
          }
        });
    }
  }, []);

  function handleCheckIn(bookingId) {
    setCheckedInIds((prev) => ({
      ...prev,
      [bookingId]: true,
    }));
  }

  return (
    <div className="user-portal-page">
      <UserSidebar />

      <main className="user-portal-main">
        <section className="user-portal-hero">
          <div className="user-portal-container">
            <div className="user-portal-header">
              <div className="user-portal-badge">Dr Smart &bull; Consultations</div>
              <h1 className="user-portal-title">
                Your <span className="user-portal-highlight">Doctor Appointments</span>
              </h1>
              <p className="user-portal-subtitle">
                Track your upcoming clinical consultations, live token numbers, and queue status in real time.
              </p>
            </div>

            <div className="bookings-action-bar">
              <span className="bookings-count-badge">
                {bookings.length === 1
                  ? "1 Scheduled Consultation"
                  : `${bookings.length} Scheduled Consultations`}
              </span>

              <button
                type="button"
                className="btn-new-appointment"
                onClick={() => navigate("/User/booking")}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Book New Appointment</span>
              </button>
            </div>

            {bookings.length > 0 ? (
              <div className="bookings-grid">
                {bookings.map((booking) => {
                  const isCheckedIn = checkedInIds[booking.id] || String(booking.status).toLowerCase() === "arrived";
                  const patientName = booking.patient_name || booking.profile?.name || "Patient";
                  const patientAge = booking.patient_age || booking.profile?.age ? `(Age ${booking.patient_age || booking.profile?.age})` : "";
                  const doctorId = booking.doctor_id || booking.doctorId || "DR-00124";
                  const doctorName = booking.doctor_name || booking.doctor || "General Practitioner";
                  const bookingTime = booking.booking_time || booking.time || "Regular Slot";
                  const bookingDate = booking.booking_date || booking.bookingDate || booking.day || "Scheduled";

                  return (
                    <article className="modern-booking-card" key={booking.id}>
                      <div className="booking-card-top">
                        <div className="booking-doctor-info">
                          <div className="booking-doctor-avatar" aria-hidden="true">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="booking-doctor-name">{doctorName}</h3>
                            <span className="booking-doctor-id">Ref: {doctorId}</span>
                          </div>
                        </div>
                      </div>

                      <div className="booking-token-box">
                        <span className="booking-token-label">Live Token</span>
                        <span className="booking-token-val">
                          {booking.token_number ? `#${booking.token_number}` : (booking.token || `#${String(booking.id).slice(-4)}`)}
                        </span>
                      </div>

                      <div className="booking-details-rows">
                        <div className="booking-detail-pill">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          <span>
                            <strong>Date:</strong>{" "}
                            {formatDateDisplay(bookingDate)}
                          </span>
                        </div>

                        <div className="booking-detail-pill">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span><strong>Time:</strong> {bookingTime}</span>
                        </div>

                        <div className="booking-detail-pill">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                          <span><strong>Patient:</strong> {patientName} {patientAge}</span>
                        </div>
                      </div>

                      <div className="booking-card-footer">
                        <div className="booking-status-indicator">
                          <span style={{ fontSize: "0.9rem" }}>●</span>
                          <span>{isCheckedIn ? "Checked In at Clinic" : (booking.status || "Confirmed")}</span>
                        </div>

                        <button
                          type="button"
                          className="btn-location-action"
                          onClick={() => handleCheckIn(booking.id)}
                        >
                          {isCheckedIn ? "Arrived" : "I'm at Clinic"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="portal-empty-card">
                <div className="empty-state-icon" aria-hidden="true">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <h3>No Appointments Yet</h3>
                <p>
                  You don&apos;t have any upcoming doctor appointments. Search for a clinic by doctor booking number to reserve your consultation slot and live token.
                </p>
                <button
                  type="button"
                  className="btn-empty-action"
                  onClick={() => navigate("/User/booking")}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <span>Find &amp; Book a Doctor</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
