import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import { bookingsStorageKey } from "../../User/data/profiles";
import { findDoctorByPhone, createGuestBooking } from "../../api";
import "./Guest.Booking.css";

const weekdaysList = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDayNameFromDate(dateStr) {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return weekdaysList[date.getDay()];
  } catch {
    return "";
  }
}

function getInitialBookingDate(workingDays) {
  const today = new Date();
  const todayDayName = weekdaysList[today.getDay()];
  if (!workingDays || workingDays.length === 0 || workingDays.includes(todayDayName)) {
    return getTodayDateString();
  }
  for (let i = 1; i <= 7; i++) {
    const next = new Date(today);
    next.setDate(today.getDate() + i);
    const dayName = weekdaysList[next.getDay()];
    if (workingDays.includes(dayName)) {
      const year = next.getFullYear();
      const month = String(next.getMonth() + 1).padStart(2, "0");
      const day = String(next.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  }
  return getTodayDateString();
}

function getUpcomingDates(workingDays, count = 5) {
  const list = [];
  const today = new Date();
  for (let i = 0; i < 21 && list.length < count; i++) {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + i);
    const dayName = weekdaysList[candidate.getDay()];
    if (!workingDays || workingDays.length === 0 || workingDays.includes(dayName)) {
      const year = candidate.getFullYear();
      const month = String(candidate.getMonth() + 1).padStart(2, "0");
      const day = String(candidate.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;
      const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${dayName.slice(0, 3)}, ${candidate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
      list.push({ dateStr, dayName, label });
    }
  }
  return list;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function getNextDateForWeekday(day) {
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + i);
    if (weekdaysList[candidate.getDay()].toLowerCase() === (day || "").toLowerCase()) {
      const year = candidate.getFullYear();
      const month = String(candidate.getMonth() + 1).padStart(2, "0");
      const d = String(candidate.getDate()).padStart(2, "0");
      return `${year}-${month}-${d}`;
    }
  }
  return getTodayDateString();
}

function parseArrayField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
    }
    return value.split(/,\s*/).map((item) => item.trim()).filter(Boolean);
  }
  return [String(value)];
}

function getInitialGuestDoctor() {
  const stored = getStoredDoctorProfile();
  if (stored && stored.name) {
    const workingDays = stored.workingDays?.length ? stored.workingDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const sessionTimes = stored.sessionTimes?.length ? stored.sessionTimes : ["09:00 - 12:00", "14:00 - 17:00"];
    return {
      id: stored.id || 1,
      bookingNumber: stored.bookingNumber || stored.phoneNumber || "DR-001",
      name: stored.name,
      specialty: stored.specialty || "General Physician",
      qualifications: stored.qualifications || "MBBS, MD",
      phone: stored.phoneNumber || "",
      workingDays,
      sessionTimes,
    };
  }
  return null;
}

export default function GuestBooking() {
  const navigate = useNavigate();

  const [bookingNumber, setBookingNumber] = useState(() => {
    const initialDoc = getInitialGuestDoctor();
    return initialDoc?.phone || initialDoc?.bookingNumber || "";
  });
  const [doctor, setDoctor] = useState(getInitialGuestDoctor);
  const [searchStatus, setSearchStatus] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const [bookingDate, setBookingDate] = useState(() => {
    const initialDoc = getInitialGuestDoctor();
    return getInitialBookingDate(initialDoc?.workingDays || []);
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    const initialDoc = getInitialGuestDoctor();
    const initDate = getInitialBookingDate(initialDoc?.workingDays || []);
    return getDayNameFromDate(initDate) || (initialDoc?.workingDays?.[0] || "");
  });
  const [selectedSlot, setSelectedSlot] = useState(() => {
    const initialDoc = getInitialGuestDoctor();
    return initialDoc?.sessionTimes?.[0] || "09:00 - 12:00";
  });

  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [patientPhone, setPatientPhone] = useState("");

  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function searchDoctorByNumber(numberToSearch) {
    const query = (numberToSearch !== undefined ? numberToSearch : bookingNumber).trim();
    if (!query) {
      setDoctor(null);
      setSearchStatus("Please type a doctor phone number.");
      return;
    }

    setIsSearching(true);
    setSearchStatus("Searching for doctor...");

    try {
      const data = await findDoctorByPhone(query);
      const doctorData = Array.isArray(data) ? data[0] : (data.doctor || data);
      if (doctorData && (doctorData.name || doctorData.id)) {
        const workingDays = parseArrayField(doctorData.available_days || doctorData.working_days);
        const sessionTimes = parseArrayField(doctorData.consultation_time || doctorData.session_times);
        const quals = Array.isArray(doctorData.medical_qualifications)
          ? doctorData.medical_qualifications.join(", ")
          : doctorData.medical_qualifications || "MBBS";

        const loadedDoc = {
          id: doctorData.id || 1,
          name: doctorData.name,
          specialty: doctorData.specialty || "Medical Practitioner",
          bookingNumber: doctorData.phone_number || query,
          qualifications: quals,
          phone: doctorData.phone_number || query,
          workingDays: workingDays.length ? workingDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          sessionTimes: sessionTimes.length ? sessionTimes : ["09:00 - 12:00", "14:00 - 17:00"],
        };

        setDoctor(loadedDoc);
        const nextDate = getInitialBookingDate(loadedDoc.workingDays);
        setBookingDate(nextDate);
        setSelectedDate(getDayNameFromDate(nextDate) || loadedDoc.workingDays[0] || "");
        setSelectedSlot(loadedDoc.sessionTimes[0] || "09:00 - 12:00");
        setSearchStatus("");
        setIsSearching(false);
        return;
      }
      setDoctor(null);
      setSearchStatus("Doctor not found for phone: " + query);
    } catch (err) {
      const stored = getStoredDoctorProfile();
      const cleanNumbers = query.replace(/\D/g, "");
      if (
        stored &&
        (stored.phoneNumber?.replace(/\D/g, "").includes(cleanNumbers) ||
          stored.name?.toLowerCase().includes(query.toLowerCase()))
      ) {
        const workingDays = stored.workingDays?.length ? stored.workingDays : ["Monday", "Tuesday", "Wednesday"];
        const sessionTimes = stored.sessionTimes?.length ? stored.sessionTimes : ["09:00 - 12:00", "14:00 - 17:00"];
        const docObj = {
          id: stored.id || 1,
          name: stored.name,
          specialty: stored.specialty || "General Physician",
          bookingNumber: stored.phoneNumber || "DR-001",
          qualifications: stored.qualifications || "MBBS, MD",
          phone: stored.phoneNumber || "",
          workingDays,
          sessionTimes,
        };
        setDoctor(docObj);
        const nextDate = getInitialBookingDate(workingDays);
        setBookingDate(nextDate);
        setSelectedDate(getDayNameFromDate(nextDate) || workingDays[0] || "");
        setSelectedSlot(sessionTimes[0] || "");
        setSearchStatus("");
      } else {
        setDoctor(null);
        setSearchStatus(err.message || "No doctor found for this phone number.");
      }
    } finally {
      setIsSearching(false);
    }
  }

  function handleDateChange(e) {
    const newDate = e.target.value;
    setBookingDate(newDate);
    const derivedDay = getDayNameFromDate(newDate);
    if (derivedDay) {
      setSelectedDate(derivedDay);
    }
  }

  function handleSelectQuickDate(dateStr, dayName) {
    setBookingDate(dateStr);
    setSelectedDate(dayName);
  }

  function handleDayChipClick(day) {
    setSelectedDate(day);
    setBookingDate(getNextDateForWeekday(day));
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setBookingError("");

    const name = patientName.trim();
    const age = Number(patientAge);
    const phone = patientPhone.trim();

    if (!name) {
      setBookingError("Please enter the patient's full name.");
      return;
    }
    if (Number.isNaN(age) || age <= 0 || age > 125) {
      setBookingError("Please enter a valid age.");
      return;
    }
    if (!phone || phone.length < 7) {
      setBookingError("Please enter a valid phone number.");
      return;
    }
    if (!doctor) {
      setBookingError("Please search and select a doctor first.");
      return;
    }
    if (!bookingDate) {
      setBookingError("Please choose a booking date.");
      return;
    }
    if (!selectedDate) {
      setBookingError("Please choose an available appointment date.");
      return;
    }
    if (!selectedSlot) {
      setBookingError("Please choose a doctor slot time.");
      return;
    }

    setIsSubmitting(true);

    try {
      let createdBooking = null;
      try {
        const response = await createGuestBooking({
          patient_name: name,
          doctor_name: doctor.name,
          doctor_id: String(doctor.id),
          patient_age: age,
          booking_date: bookingDate,
          booking_time: selectedSlot,
          patient_phone: phone,
        });
        createdBooking = response?.booking || response;
      } catch {
      }

      const assignedTokenNumber = createdBooking?.token_number !== undefined && createdBooking?.token_number !== null
        ? createdBooking.token_number
        : 1;

      const bookingData = {
        id: createdBooking?.id ? `guest-${createdBooking.id}` : `guest-${Date.now()}`,
        token_number: assignedTokenNumber,
        token: `#${assignedTokenNumber}`,
        patient_name: createdBooking?.patient_name || name,
        patient_age: createdBooking?.patient_age || age,
        age: createdBooking?.patient_age || age,
        patient_phone: createdBooking?.patient_phone || phone,
        phone_number: createdBooking?.patient_phone || phone,
        doctor_name: createdBooking?.doctor_name || doctor.name,
        doctor_id: String(createdBooking?.doctor_id || doctor.id),
        specialty: doctor.specialty,
        booking_number: doctor.bookingNumber,
        bookingDate: createdBooking?.booking_date || bookingDate,
        booking_date: createdBooking?.booking_date || bookingDate,
        day: selectedDate,
        slot_time: createdBooking?.booking_time || selectedSlot,
        booking_time: createdBooking?.booking_time || selectedSlot,
        status: "Confirmed",
        is_guest: true,
      };

      try {
        const existing = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
        const updated = Array.isArray(existing) ? [bookingData, ...existing] : [bookingData];
        window.localStorage.setItem(bookingsStorageKey, JSON.stringify(updated));
      } catch {
      }

      setConfirmedBooking(bookingData);
    } catch (err) {
      setBookingError(err.message || "Failed to confirm booking.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setConfirmedBooking(null);
    setPatientName("");
    setPatientAge("");
    setPatientPhone("");
    setBookingError("");
  }

  return (
    <div className="guest-booking-page">
      <Navbar />

      <main className="guest-booking-container">
        <section className="account-upsell-banner" aria-label="Account benefits">
          <div className="upsell-content">
            <div className="upsell-icon-wrap" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="upsell-text">
              <h3>Create an account to get booking easily for you and your family</h3>
              <p>Save family member profiles, monitor real-time queue position, and access past prescriptions with instant one-click booking.</p>
            </div>
          </div>
          <div className="upsell-actions">
            <button
              type="button"
              className="btn-upsell-register"
              onClick={() => navigate("/User/registration")}
            >
              Register
            </button>
            <button
              type="button"
              className="btn-upsell-login"
              onClick={() => navigate("/User/login")}
            >
              Login
            </button>
          </div>
        </section>

        <div className="guest-booking-card-wrapper">
          {!confirmedBooking ? (
            <div className="guest-booking-card">
              <div className="booking-card-header">
                <h2>Guest Appointment Booking</h2>
                <p>Type the doctor&apos;s phone number below to view available dates and slot times.</p>
              </div>

              {bookingError && (
                <div className="booking-error-message" role="alert">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{bookingError}</span>
                </div>
              )}

              <form onSubmit={handleBookingSubmit} className="guest-booking-form">
                <div className="form-group-section doctor-lookup-section">
                  <span className="section-label">Doctor Selection</span>

                  <div className="form-field">
                    <label htmlFor="doctor-booking-number">
                      Doctor Phone Number <span className="required">*</span>
                    </label>
                    <div className="lookup-input-group">
                      <input
                        id="doctor-booking-number"
                        type="text"
                        placeholder="e.g. 9876543210"
                        value={bookingNumber}
                        onChange={(e) => setBookingNumber(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            searchDoctorByNumber(e.target.value);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn-lookup-doctor"
                        onClick={() => searchDoctorByNumber(bookingNumber)}
                        disabled={isSearching}
                      >
                        {isSearching ? "Searching..." : "Find Doctor"}
                      </button>
                    </div>
                  </div>

                  {searchStatus && (
                    <div className="lookup-status-note">{searchStatus}</div>
                  )}

                  {doctor && (
                    <div className="doctor-matched-card animate-appear">
                      <div className="doctor-info-badge">
                        <div className="doctor-avatar-circle" aria-hidden="true">
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                        </div>
                        <div className="doctor-text-wrap">
                          <strong className="doctor-name">{doctor.name}</strong>
                          <span className="doctor-spec">
                            {doctor.specialty} &bull; {doctor.qualifications} &bull; <em>Phone: {doctor.phone}</em>
                          </span>
                        </div>
                      </div>

                      <div className="guest-schedule-columns-grid">
                        <div className="guest-schedule-column booking-date-column">
                          <label htmlFor="guest-booking-date-input" className="schedule-block-label">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: "middle", marginRight: "6px" }}>
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                              <line x1="16" y1="2" x2="16" y2="6" />
                              <line x1="8" y1="2" x2="8" y2="6" />
                              <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            <span>Select Booking Date <span className="required">*</span></span>
                          </label>

                          <div className="date-picker-input-wrap">
                            <input
                              id="guest-booking-date-input"
                              type="date"
                              className="guest-date-input"
                              value={bookingDate}
                              min={getTodayDateString()}
                              onChange={handleDateChange}
                              required
                            />
                          </div>

                          <div className="booking-date-selected-badge">
                            <span>Selected: <strong>{formatDisplayDate(bookingDate)}</strong> ({selectedDate})</span>
                          </div>

                          <div className="guest-quick-dates-list">
                            <span className="schedule-block-sublabel">Upcoming Available Dates:</span>
                            <div className="pill-selector-group" role="radiogroup" aria-label="Quick upcoming dates">
                              {getUpcomingDates(doctor.workingDays).map((item) => (
                                <button
                                  key={item.dateStr}
                                  type="button"
                                  role="radio"
                                  aria-checked={bookingDate === item.dateStr}
                                  className={`schedule-pill ${bookingDate === item.dateStr ? "selected" : ""}`}
                                  onClick={() => handleSelectQuickDate(item.dateStr, item.dayName)}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="guest-schedule-column slot-time-column">
                          <label className="schedule-block-label">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: "middle", marginRight: "6px" }}>
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <span>Doctor Slot Time <span className="required">*</span></span>
                          </label>
                          <div className="pill-selector-group" role="radiogroup" aria-label="Doctor slot times">
                            {doctor.sessionTimes.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                role="radio"
                                aria-checked={selectedSlot === slot}
                                className={`schedule-pill ${selectedSlot === slot ? "selected" : ""}`}
                                onClick={() => setSelectedSlot(slot)}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>

                          <div className="guest-working-days-note">
                            <span className="schedule-block-sublabel">Weekly Clinic Schedule:</span>
                            <div className="pill-selector-group">
                              {doctor.workingDays.map((day) => (
                                <button
                                  key={day}
                                  type="button"
                                  className={`schedule-day-chip ${selectedDate === day ? "active" : ""}`}
                                  onClick={() => handleDayChipClick(day)}
                                >
                                  {day}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="form-group-section">
                  <span className="section-label">Patient Information</span>

                  <div className="form-field">
                    <label htmlFor="patient-name">
                      Patient Name <span className="required">*</span>
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      placeholder="e.g. John Doe"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-row-two">
                    <div className="form-field">
                      <label htmlFor="patient-age">
                        Age <span className="required">*</span>
                      </label>
                      <input
                        id="patient-age"
                        type="number"
                        placeholder="e.g. 28"
                        min="1"
                        max="125"
                        value={patientAge}
                        onChange={(e) => setPatientAge(e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="patient-phone">
                        Phone Number <span className="required">*</span>
                      </label>
                      <input
                        id="patient-phone"
                        type="tel"
                        placeholder="e.g. +91 9876543210"
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-confirm-guest-booking"
                  disabled={isSubmitting || !doctor}
                >
                  {isSubmitting ? "Generating Consultation Token..." : "Confirm Guest Booking & Get Token"}
                </button>
              </form>
            </div>
          ) : (
            <div className="token-confirmation-card animate-appear">
              <div className="confirmation-badge-success">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Appointment Confirmed</span>
              </div>

              <div className="token-number-box">
                <span className="token-label">Your Consultation Token</span>
                <strong className="token-value">#{confirmedBooking.token_number}</strong>
                <span className="token-sub">Please present this token at the clinic reception.</span>
              </div>

              <div className="token-details-grid">
                <div className="token-detail-item">
                  <span className="detail-key">Patient Name</span>
                  <span className="detail-val">{confirmedBooking.patient_name}</span>
                </div>
                <div className="token-detail-item">
                  <span className="detail-key">Age</span>
                  <span className="detail-val">{confirmedBooking.age} yrs</span>
                </div>
                <div className="token-detail-item">
                  <span className="detail-key">Phone Number</span>
                  <span className="detail-val">{confirmedBooking.phone_number}</span>
                </div>
                <div className="token-detail-item">
                  <span className="detail-key">Doctor Name</span>
                  <span className="detail-val">{confirmedBooking.doctor_name}</span>
                </div>
                <div className="token-detail-item">
                  <span className="detail-key">Booking Date</span>
                  <span className="detail-val">{formatDisplayDate(confirmedBooking.bookingDate)} ({confirmedBooking.day})</span>
                </div>
                <div className="token-detail-item">
                  <span className="detail-key">Doctor Phone / Session</span>
                  <span className="detail-val">{confirmedBooking.booking_number} ({confirmedBooking.slot_time})</span>
                </div>
              </div>

              <div className="confirmation-account-reminder">
                <p>
                  <strong>Tip:</strong> Create an account to get booking easily for you and your family next time.
                </p>
                <div className="reminder-actions">
                  <button
                    type="button"
                    className="btn-upsell-register"
                    onClick={() => navigate("/User/registration")}
                  >
                    Register
                  </button>
                  <button
                    type="button"
                    className="btn-upsell-login"
                    onClick={() => navigate("/User/login")}
                  >
                    Login
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="btn-book-another"
                onClick={handleReset}
              >
                Book Another Appointment
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}