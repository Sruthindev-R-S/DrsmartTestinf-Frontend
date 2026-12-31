import { weekdays } from "./doctorSchedule.js";

export const doctorProfileStorageKey = "drsmart-doctor-profile";

function parseConsultationTimes(profile) {
  if (Array.isArray(profile.consultation_time)) {
    return profile.consultation_time.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (Array.isArray(profile.session_times) && profile.session_times.length > 0) {
    return profile.session_times.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (Array.isArray(profile.sessionTimes) && profile.sessionTimes.length > 0) {
    return profile.sessionTimes.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof profile.consultation_time === "string" && profile.consultation_time.trim()) {
    return profile.consultation_time.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizeLeaveDates(profile) {
  const raw = Array.isArray(profile.leave_dates)
    ? profile.leave_dates
    : Array.isArray(profile.leaveDates)
    ? profile.leaveDates
    : [];
  return [...new Set(raw.filter(Boolean).map((item) => String(item).trim()).filter(Boolean))];
}

function normalizeLeaveSlots(profile) {
  const raw = Array.isArray(profile.leave_slots)
    ? profile.leave_slots
    : Array.isArray(profile.leaveSlots)
    ? profile.leaveSlots
    : [];
  return raw
    .filter((slot) => slot && typeof slot === "object" && slot.date && slot.time)
    .map((slot) => ({
      date: String(slot.date).trim(),
      time: String(slot.time).trim(),
    }));
}

const WEEKDAY_ALIASES = {
  mon: "Monday",
  monday: "Monday",
  tue: "Tuesday",
  tues: "Tuesday",
  tuesday: "Tuesday",
  wed: "Wednesday",
  wednesday: "Wednesday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  thursday: "Thursday",
  fri: "Friday",
  friday: "Friday",
  sat: "Saturday",
  saturday: "Saturday",
  sun: "Sunday",
  sunday: "Sunday",
};

function normalizeWorkingDays(profile) {
  const raw = Array.isArray(profile.available_days)
    ? profile.available_days
    : Array.isArray(profile.workingDays)
    ? profile.workingDays
    : Array.isArray(profile.working_days)
    ? profile.working_days
    : typeof profile.available_days === "string"
    ? profile.available_days.split(",")
    : typeof profile.workingDays === "string"
    ? profile.workingDays.split(",")
    : [];

  const normalized = raw
    .map((item) => WEEKDAY_ALIASES[String(item || "").trim().toLowerCase()])
    .filter(Boolean);

  return weekdays.filter((day) => normalized.includes(day));
}

export function normalizeDoctorProfile(profile = {}) {
  const qualifications = Array.isArray(profile.medical_qualifications)
    ? profile.medical_qualifications.join(", ")
    : Array.isArray(profile.qualifications)
    ? profile.qualifications.join(", ")
    : profile.qualifications || "";

  // The flat fields in a new API response are summaries. An empty schedule means closed.
  const mapped = profile.schedule && typeof profile.schedule === "object" && !Array.isArray(profile.schedule);
  const workingDays = mapped
    ? weekdays.filter((day) => Array.isArray(profile.schedule[day]))
    : normalizeWorkingDays(profile);
  const shared = mapped ? [] : parseConsultationTimes(profile);
  const schedule = Object.fromEntries(workingDays.map((day) => [
    day, mapped ? parseConsultationTimes({ consultation_time: profile.schedule[day] }) : [...shared],
  ]));
  const sessionTimes = [...new Set(Object.values(schedule).flat())];

  return {
    id: profile.id || null,
    name: profile.name || "",
    email: profile.email || "",
    phoneNumber: profile.phone_number || profile.phoneNumber || profile.phone || "",
    specialty: profile.specialty || "",
    profileUrl: profile.profile_url || profile.profileUrl || profile.image || "",
    image: profile.profile_url || profile.profileUrl || profile.image || "",
    bookingNumber: profile.bookingNumber || profile.clinic_reference || profile.clinicReference || profile.clinic_ref || (profile.id ? `DR-${String(profile.id).padStart(5, "0")}` : ""),
    qualifications,
    medical_qualifications: Array.isArray(profile.medical_qualifications) ? profile.medical_qualifications : (qualifications ? qualifications.split(", ") : []),
    schedule,
    sessionTimes,
    leaveDates: normalizeLeaveDates(profile),
    leaveSlots: normalizeLeaveSlots(profile),
    workingDays,
    verified: Boolean(profile.verified),
  };
}

export function getStoredDoctorProfile() {
  try {
    const storedProfile = window.localStorage.getItem(doctorProfileStorageKey);
    if (!storedProfile) return null;
    return normalizeDoctorProfile(JSON.parse(storedProfile));
  } catch {
    return null;
  }
}

export function saveDoctorProfile(profile) {
  const normalized = normalizeDoctorProfile(profile);
  window.localStorage.setItem(doctorProfileStorageKey, JSON.stringify(normalized));
  return normalized;
}

export function clearDoctorProfile() {
  window.localStorage.removeItem(doctorProfileStorageKey);
}
