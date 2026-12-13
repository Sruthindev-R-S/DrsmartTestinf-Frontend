export const doctorProfileStorageKey = "drsmart-doctor-profile";

export function normalizeDoctorProfile(profile = {}) {
  const qualifications = Array.isArray(profile.medical_qualifications)
    ? profile.medical_qualifications.join(", ")
    : Array.isArray(profile.qualifications)
    ? profile.qualifications.join(", ")
    : profile.qualifications || "";

  const workingDays = Array.isArray(profile.available_days)
    ? profile.available_days
    : Array.isArray(profile.workingDays)
    ? profile.workingDays
    : Array.isArray(profile.working_days)
    ? profile.working_days
    : [];

  const sessionTimes = Array.isArray(profile.sessionTimes) && profile.sessionTimes.length > 0
    ? profile.sessionTimes
    : Array.isArray(profile.session_times) && profile.session_times.length > 0
    ? profile.session_times
    : Array.isArray(profile.consultation_time)
    ? profile.consultation_time
    : profile.consultation_time
    ? [profile.consultation_time]
    : [];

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
    consultation_time: profile.consultation_time || sessionTimes.join(", ") || "",
    sessionTimes,
    leaveDates: Array.isArray(profile.leave_dates)
      ? profile.leave_dates
      : Array.isArray(profile.leaveDates)
      ? profile.leaveDates
      : [],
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
