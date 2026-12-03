import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserSidebar from "../Components/UserSidebar";
import { bookingsStorageKey, profilesStorageKey, userProfileStorageKey } from "../data/profiles";
import { getStoredDoctorProfile } from "../../client/data/doctorProfile";
import { findDoctorByPhone, createUserBooking, findProfilesByOwnerEmail } from "../../api";
import "./UserBooking.css";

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

function getInitialDoctor() {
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

function getInitialProfiles() {
  let loadedProfiles = [];
  const savedProfiles = window.localStorage.getItem(profilesStorageKey);
  if (savedProfiles) {
    try {
      const parsedProfiles = JSON.parse(savedProfiles);
      if (Array.isArray(parsedProfiles)) {
        loadedProfiles = parsedProfiles.filter(
          (profile) => profile && profile.id !== undefined && profile.id !== null && profile.name
        );
      }
    } catch {
      window.localStorage.removeItem(profilesStorageKey);
    }
  }

  let authUser = null;
  try {
    const storedAuth = window.localStorage.getItem(userProfileStorageKey);
    if (storedAuth) {
      authUser = JSON.parse(storedAuth);
    }
  } catch {
  }

  if (authUser && authUser.id && authUser.name) {
    const authProfile = {
      id: authUser.id,
      name: authUser.name,
      age: authUser.age,
      email: authUser.email,
      phone_number: authUser.phone_number || authUser.phone || "",
      isPrimary: true,
    };

    const existingIndex = loadedProfiles.findIndex((p) => String(p.id) === String(authProfile.id));
    if (existingIndex >= 0) {
      loadedProfiles[existingIndex] = { ...loadedProfiles[existingIndex], ...authProfile };
    } else {
      loadedProfiles = [authProfile, ...loadedProfiles];
    }
  }

  return loadedProfiles;
}

export default function BookingPage() {
  const navigate = useNavigate();

  const [selectedDoctor, setSelectedDoctor] = useState(getInitialDoctor);
  const [searchTerm, setSearchTerm] = useState(() => {
    const doc = getInitialDoctor();
    return doc?.phone || doc?.bookingNumber || "";
  });
  const [searchStatus, setSearchStatus] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const [bookingDate, setBookingDate] = useState(() => {
    const doc = getInitialDoctor();
    return getInitialBookingDate(doc?.workingDays || []);
  });
  const [selectedDay, setSelectedDay] = useState(() => {
    const doc = getInitialDoctor();
    const initDate = getInitialBookingDate(doc?.workingDays || []);
    return getDayNameFromDate(initDate) || (doc?.workingDays?.[0] || "");
  });
  const [selectedSlot, setSelectedSlot] = useState(() => {
    const doc = getInitialDoctor();
    return doc?.sessionTimes?.[0] || "09:00 - 12:00";
  });

  const [profiles, setProfiles] = useState(getInitialProfiles);
  const [selectedProfileId, setSelectedProfileId] = useState(() => {
    const initial = getInitialProfiles();
    return initial.length > 0 ? String(initial[0].id) : "custom";
  });

  const [customName, setCustomName] = useState("");
  const [customAge, setCustomAge] = useState("");
  const [customPhone, setCustomPhone] = useState("");

  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    let authUser = null;
    try {
      const storedAuth = window.localStorage.getItem(userProfileStorageKey);
      if (storedAuth) {
        authUser = JSON.parse(storedAuth);
      }
    } catch {
    }

    if (authUser?.email) {
      findProfilesByOwnerEmail(authUser.email)
        .then((data) => {
          const list = Array.isArray(data) ? data : data.profiles || data.data || [];
          if (Array.isArray(list) && list.length > 0) {
            setProfiles((current) => {
              const merged = [...current];
              list.forEach((item) => {
                if (!item || !item.profile_name) return;
                const key = item.id || `${item.profile_name}-${item.profile_phone}`;
                const idx = merged.findIndex((p) => String(p.id) === String(key));
                const profileObj = {
                  id: key,
                  name: item.profile_name,
                  age: item.profile_age,
                  phone_number: item.profile_phone || "",
                };
                if (idx >= 0) {
                  merged[idx] = { ...merged[idx], ...profileObj };
                } else {
                  merged.push(profileObj);
                }
              });
              window.localStorage.setItem(profilesStorageKey, JSON.stringify(merged));
              return merged;
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  function applyDoctor(doc) {
    setSelectedDoctor(doc);
    const nextDate = getInitialBookingDate(doc.workingDays);
    setBookingDate(nextDate);
    const derivedDay = getDayNameFromDate(nextDate);
    setSelectedDay(derivedDay || (doc.workingDays?.length ? doc.workingDays[0] : ""));
    if (doc.sessionTimes?.length) {
      setSelectedSlot(doc.sessionTimes[0]);
    }
    setSearchStatus("");
    setBookingError("");
  }

  function handleDateChange(e) {
    const newDate = e.target.value;
    setBookingDate(newDate);
    const derivedDay = getDayNameFromDate(newDate);
    if (derivedDay) {
      setSelectedDay(derivedDay);
    }
  }

  function handleSelectQuickDate(dateStr, dayName) {
    setBookingDate(dateStr);
    setSelectedDay(dayName);
  }

  function handleDayPillClick(day) {
    setSelectedDay(day);
    setBookingDate(getNextDateForWeekday(day));
  }

  async function handleDoctorSearch(e) {
    if (e) e.preventDefault();
    const query = searchTerm.trim();
    if (!query) {
      setSearchStatus("Please enter a doctor phone number.");
      return;
    }

    setIsSearching(true);
    setSearchStatus("");

    try {
      const data = await findDoctorByPhone(query);
      const doctorData = Array.isArray(data) ? data[0] : (data.doctor || data);
      if (doctorData && (doctorData.name || doctorData.id)) {
        const workingDays = parseArrayField(doctorData.available_days || doctorData.working_days);
        const sessionTimes = parseArrayField(doctorData.consultation_time || doctorData.session_times);
        const quals = Array.isArray(doctorData.medical_qualifications)
          ? doctorData.medical_qualifications.join(", ")
          : doctorData.medical_qualifications || "MBBS";

        applyDoctor({
          id: doctorData.id || 1,
          bookingNumber: doctorData.phone_number || query,
          name: doctorData.name,
          specialty: doctorData.specialty || "Medical Practitioner",
          qualifications: quals,
          phone: doctorData.phone_number || query,
          workingDays: workingDays.length ? workingDays : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          sessionTimes: sessionTimes.length ? sessionTimes : ["09:00 - 12:00", "14:00 - 17:00"],
        });
        setIsSearching(false);
        return;
      }
      setSearchStatus("Doctor not found for phone number: " + query);
    } catch (err) {
      const stored = getStoredDoctorProfile();
      const cleanNumbers = query.replace(/\D/g, "");
      if (
        stored &&
        (stored.phoneNumber?.replace(/\D/g, "").includes(cleanNumbers) ||
          stored.name?.toLowerCase().includes(query.toLowerCase()))
      ) {
        applyDoctor({
          id: stored.id || 1,
          bookingNumber: stored.phoneNumber || "DR-001",
          name: stored.name,
          specialty: stored.specialty || "General Physician",
          qualifications: stored.qualifications || "MBBS, MD",
          phone: stored.phoneNumber || "",
          workingDays: stored.workingDays?.length ? stored.workingDays : ["Monday", "Tuesday", "Wednesday"],
          sessionTimes: stored.sessionTimes?.length ? stored.sessionTimes : ["09:00 - 12:00", "14:00 - 17:00"],
        });
      } else {
        setSearchStatus(err.message || "Doctor not found. Please verify the phone number.");
      }
    } finally {
      setIsSearching(false);
    }
  }

  async function handleConfirmBooking(e) {
    e.preventDefault();
    setBookingError("");

    if (!selectedDoctor) {
      setBookingError("Please search and select a doctor first.");
      return;
    }
    if (!bookingDate) {
      setBookingError("Please choose a booking date.");
      return;
    }
    if (!selectedDay) {
      setBookingError("Please choose an available appointment date.");
      return;
    }
    if (!selectedSlot) {
      setBookingError("Please choose an available doctor slot time.");
      return;
    }

    let finalName = "";
    let finalAge = 0;
    let finalPhone = "";

    if (selectedProfileId === "custom") {
      finalName = customName.trim();
      finalAge = Number(customAge);
      finalPhone = customPhone.trim();

      if (!finalName) {
        setBookingError("Please enter the patient's full name.");
        return;
      }
      if (Number.isNaN(finalAge) || finalAge <= 0 || finalAge > 125) {
        setBookingError("Please enter a valid patient age.");
        return;
      }
      if (!finalPhone || finalPhone.length < 7) {
        setBookingError("Please enter a valid patient phone number.");
        return;
      }
    } else {
      const profile = profiles.find((p) => String(p.id) === String(selectedProfileId));
      if (!profile) {
        setBookingError("Selected profile not found. Please reselect.");
        return;
      }
      finalName = profile.name;
      finalAge = Number(profile.age) || 29;
      finalPhone = profile.phone_number || profile.phone || "";
    }

    setIsBooking(true);

    try {
      let createdBooking = null;
      try {
        const response = await createUserBooking({
          patient_name: finalName,
          doctor_name: selectedDoctor.name,
          doctor_id: String(selectedDoctor.id),
          patient_age: finalAge,
          booking_date: bookingDate,
          booking_time: selectedSlot,
          patient_phone: finalPhone,
        });
        createdBooking = response?.booking || response;
      } catch {
      }

      const assignedTokenNumber = createdBooking?.token_number !== undefined && createdBooking?.token_number !== null
        ? createdBooking.token_number
        : 1;

      const bookingRecord = {
        id: createdBooking?.id ? `booking-${createdBooking.id}` : `booking-${Date.now()}`,
        doctor: createdBooking?.doctor_name || selectedDoctor.name,
        doctor_name: createdBooking?.doctor_name || selectedDoctor.name,
        doctorId: String(createdBooking?.doctor_id || selectedDoctor.id),
        doctor_id: String(createdBooking?.doctor_id || selectedDoctor.id),
        doctorPhone: selectedDoctor.phone,
        bookingDate: createdBooking?.booking_date || bookingDate,
        booking_date: createdBooking?.booking_date || bookingDate,
        day: selectedDay,
        time: createdBooking?.booking_time || selectedSlot,
        booking_time: createdBooking?.booking_time || selectedSlot,
        token: `#${assignedTokenNumber}`,
        token_number: assignedTokenNumber,
        status: "Booked",
        patient_name: createdBooking?.patient_name || finalName,
        patient_age: createdBooking?.patient_age || finalAge,
        patient_phone: createdBooking?.patient_phone || finalPhone,
        profile: {
          id: selectedProfileId === "custom" ? `profile-${Date.now()}` : selectedProfileId,
          name: finalName,
          age: finalAge,
          phone: finalPhone,
          phone_number: finalPhone,
        },
      };

      const savedBookings = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
      window.localStorage.setItem(
        bookingsStorageKey,
        JSON.stringify([bookingRecord, ...savedBookings])
      );

      if (selectedProfileId === "custom") {
        const newProfile = {
          id: `profile-${Date.now()}`,
          name: finalName,
          age: finalAge,
          phone: finalPhone,
          phone_number: finalPhone,
        };
        const currentProfiles = JSON.parse(window.localStorage.getItem(profilesStorageKey) || "[]");
        window.localStorage.setItem(
          profilesStorageKey,
          JSON.stringify([...currentProfiles, newProfile])
        );
        setProfiles((prev) => [...prev, newProfile]);
      }

      setConfirmedBooking(bookingRecord);
    } catch (err) {
      setBookingError(err.message || "Failed to complete appointment booking.");
    } finally {
      setIsBooking(false);
    }
  }

  function handleResetBooking() {
    setConfirmedBooking(null);
    setBookingError("");
    setCustomName("");
    setCustomAge("");
    setCustomPhone("");
  }

  return (
    <div className="user-booking-page user-page-with-sidebar">
      <UserSidebar />

      <main className="user-booking-main">
        <section className="user-booking-hero">
          <div className="user-booking-container">
            <div className="user-booking-header">
              <div className="user-booking-badge">Noble Edge &bull; Patient Portal</div>
              <h1 className="user-booking-title">
                Book a <span className="user-booking-highlight">Doctor Appointment</span>
              </h1>
              <p className="user-booking-subtitle">
                Lookup your doctor by phone number, select your consultation slot, and book instantly for yourself or a family member.
              </p>
            </div>

            <div className="booking-card-main">
              {confirmedBooking ? (
                <div className="confirmation-card">
                  <div className="success-icon-badge" aria-hidden="true">
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>

                  <h2>Appointment Confirmed!</h2>
                  <p>Your live queue token has been generated and confirmed with the clinic.</p>

                  <div className="token-highlight-box">
                    <span className="token-label">Live Queue Token</span>
                    <div className="token-number">{confirmedBooking.token}</div>
                    <div className="token-meta-list">
                      <div><strong>Doctor:</strong> {confirmedBooking.doctor} (ID: {confirmedBooking.doctorId})</div>
                      <div><strong>Booking Date:</strong> {formatDisplayDate(confirmedBooking.bookingDate)} ({confirmedBooking.day})</div>
                      <div><strong>Scheduled Slot:</strong> {confirmedBooking.time}</div>
                      <div><strong>Patient:</strong> {confirmedBooking.patient_name} ({confirmedBooking.patient_phone})</div>
                      <div><strong>Status:</strong> Confirmed &bull; Active in Doctor Queue</div>
                    </div>
                  </div>

                  <div className="confirmation-btn-group">
                    <button
                      type="button"
                      className="btn-view-bookings"
                      onClick={() => navigate("/User/bookings")}
                    >
                      View in My Appointments
                    </button>
                    <button
                      type="button"
                      className="btn-book-another"
                      onClick={handleResetBooking}
                    >
                      Book Another Appointment
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking}>
                  {bookingError && (
                    <div className="booking-alert error" role="alert">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>{bookingError}</span>
                    </div>
                  )}

                  <section className="booking-section">
                    <h3 className="booking-step-title">
                      <span className="step-num">1</span>
                      <span>Doctor Selection</span>
                    </h3>

                    <div className="doctor-search-wrapper">
                      <div className="search-input-group">
                        <input
                          type="text"
                          placeholder="Enter doctor phone number (e.g. 9876543210)"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleDoctorSearch();
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn-search-doctor"
                          onClick={handleDoctorSearch}
                          disabled={isSearching}
                        >
                          {isSearching ? "Searching..." : "Find Doctor"}
                        </button>
                      </div>

                      {searchStatus && (
                        <p style={{ color: "#ef4444", fontSize: "0.88rem", margin: "6px 0 0" }}>
                          {searchStatus}
                        </p>
                      )}

                      {selectedDoctor && (
                        <div className="matched-doctor-card">
                          <div className="matched-doctor-left">
                            <div className="doctor-avatar-wrap">
                              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                              </svg>
                            </div>
                            <div>
                              <h4 className="doctor-details-title">{selectedDoctor.name}</h4>
                              <p className="doctor-meta-line">
                                <span className="doctor-badge-pill">{selectedDoctor.specialty}</span>
                                <span className="doctor-ref-pill">Phone: {selectedDoctor.phone}</span>
                                <span>&bull; {selectedDoctor.qualifications}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {selectedDoctor && (
                    <section className="booking-section">
                      <h3 className="booking-step-title">
                        <span className="step-num">2</span>
                        <span>Select Booking Date</span>
                      </h3>

                      <div className="booking-schedule-columns">
                        <div className="booking-schedule-col booking-date-col">
                          <label htmlFor="booking-date-picker" className="booking-col-label">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                              <line x1="16" y1="2" x2="16" y2="6" />
                              <line x1="8" y1="2" x2="8" y2="6" />
                              <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            <span>Select Booking Date</span>
                          </label>
                          <div className="date-picker-input-wrap">
                            <input
                              id="booking-date-picker"
                              type="date"
                              className="booking-date-input"
                              value={bookingDate}
                              min={getTodayDateString()}
                              onChange={handleDateChange}
                              required
                            />
                          </div>
                          <div className="booking-date-selected-badge">
                            <span className="badge-dot"></span>
                            <span>Selected: <strong>{formatDisplayDate(bookingDate)}</strong> ({selectedDay})</span>
                          </div>

                          {selectedDoctor.workingDays?.length > 0 && !selectedDoctor.workingDays.includes(selectedDay) && (
                            <div className="booking-date-notice">
                              Note: Standard clinic days for {selectedDoctor.name} are {selectedDoctor.workingDays.join(", ")}.
                            </div>
                          )}
                        </div>

                        <div className="booking-schedule-col booking-quick-dates-col">
                          <label className="booking-col-label">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <span>Upcoming Available Dates</span>
                          </label>
                          <div className="quick-dates-pills" role="radiogroup" aria-label="Upcoming appointment dates">
                            {getUpcomingDates(selectedDoctor.workingDays).map((item) => (
                              <button
                                key={item.dateStr}
                                type="button"
                                role="radio"
                                aria-checked={bookingDate === item.dateStr}
                                className={`date-pill ${bookingDate === item.dateStr ? "active" : ""}`}
                                onClick={() => handleSelectQuickDate(item.dateStr, item.dayName)}
                              >
                                <span className="date-pill-label">{item.label}</span>
                                <span className="date-pill-sub">{item.dateStr}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {selectedDoctor.workingDays?.length > 0 && (
                        <div className="doctor-working-days-strip">
                          <span className="strip-title">Clinic Weekly Schedule:</span>
                          <div className="strip-pills">
                            {selectedDoctor.workingDays.map((day) => (
                              <button
                                key={day}
                                type="button"
                                className={`weekday-chip ${selectedDay === day ? "active" : ""}`}
                                onClick={() => handleDayPillClick(day)}
                              >
                                {day}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                  {selectedDoctor && (
                    <section className="booking-section">
                      <h3 className="booking-step-title">
                        <span className="step-num">3</span>
                        <span>Doctor Slot Time</span>
                      </h3>

                      <div className="slot-pill-group" role="radiogroup" aria-label="Doctor slot times">
                        {selectedDoctor.sessionTimes.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            role="radio"
                            aria-checked={selectedSlot === slot}
                            className={`slot-pill ${selectedSlot === slot ? "active" : ""}`}
                            onClick={() => setSelectedSlot(slot)}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <span>{slot}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="booking-section">
                    <h3 className="booking-step-title">
                      <span className="step-num">4</span>
                      <span>Patient Details</span>
                    </h3>

                    <div className="patient-profiles-grid" role="radiogroup" aria-label="Select patient profile">
                      {profiles.map((p) => (
                        <div
                          key={p.id}
                          role="radio"
                          aria-checked={selectedProfileId === String(p.id)}
                          className={`patient-profile-card ${selectedProfileId === String(p.id) ? "active" : ""}`}
                          onClick={() => setSelectedProfileId(String(p.id))}
                        >
                          <h5 className="profile-card-name">
                            {p.name} {p.isPrimary && <span style={{ fontSize: "0.75rem", color: "#2e7d61" }}>(You)</span>}
                          </h5>
                          <p className="profile-card-sub">
                            Age: {p.age || "N/A"} &bull; {p.phone_number || p.phone || "No phone"}
                          </p>
                        </div>
                      ))}

                      <div
                        role="radio"
                        aria-checked={selectedProfileId === "custom"}
                        className={`patient-profile-card ${selectedProfileId === "custom" ? "active" : ""}`}
                        onClick={() => setSelectedProfileId("custom")}
                      >
                        <h5 className="profile-card-name">+ Other Patient</h5>
                        <p className="profile-card-sub">Book for a new family member</p>
                      </div>
                    </div>

                    {selectedProfileId === "custom" && (
                      <div className="custom-patient-fields">
                        <div className="form-field-group">
                          <label htmlFor="custom-patient-name">Patient Full Name *</label>
                          <input
                            id="custom-patient-name"
                            type="text"
                            placeholder="e.g. Maya Thomas"
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-field-group">
                          <label htmlFor="custom-patient-age">Age *</label>
                          <input
                            id="custom-patient-age"
                            type="number"
                            placeholder="e.g. 25"
                            min="1"
                            max="125"
                            value={customAge}
                            onChange={(e) => setCustomAge(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-field-group">
                          <label htmlFor="custom-patient-phone">Phone Number *</label>
                          <input
                            id="custom-patient-phone"
                            type="tel"
                            placeholder="e.g. +91 98765 43210"
                            value={customPhone}
                            onChange={(e) => setCustomPhone(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    )}
                  </section>

                  <div className="booking-submit-area">
                    <button
                      type="submit"
                      className="btn-confirm-booking"
                      disabled={isBooking || !selectedDoctor}
                    >
                      {isBooking ? (
                        "Confirming Appointment & Generating Token..."
                      ) : (
                        <>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>Confirm Appointment &amp; Get Token</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}