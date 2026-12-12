const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    accept: "*/*",
    ...options.headers,
  };

  if (options.body && !(options.body instanceof FormData) && typeof options.body === "object") {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, { ...options, headers });
  const serverTiming = response.headers.get("Server-Timing");
  if (import.meta.env.DEV && serverTiming) {
    console.debug(`[API timing] ${options.method || "GET"} ${path}: ${serverTiming}`);
  }
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || data.error || `Request failed with status ${response.status}`;
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function registerDoctor(doctorData) {
  return request("/dr/register", {
    method: "POST",
    body: {
      name: doctorData.name,
      email: doctorData.email,
      password: doctorData.password,
      phone_number: doctorData.phone_number || doctorData.phone,
      medical_qualifications: Array.isArray(doctorData.medical_qualifications)
        ? doctorData.medical_qualifications
        : doctorData.qualifications
        ? (Array.isArray(doctorData.qualifications) ? doctorData.qualifications : [doctorData.qualifications])
        : [],
      available_days: Array.isArray(doctorData.available_days)
        ? doctorData.available_days
        : doctorData.workingDays || [],
      count: Number(doctorData.count),
      consultation_time: Array.isArray(doctorData.consultation_time)
        ? doctorData.consultation_time.join(", ")
        : doctorData.consultation_time || doctorData.times?.join(", ") || "",
    },
  });
}

export function verifyDoctorEmail(data) {
  return request("/dr/verify-email", {
    method: "POST",
    body: {
      email: data.email,
      otp: String(data.otp).trim(),
    },
  });
}

export function loginDoctor(credentials) {
  const body = {
    email: credentials.email,
    password: credentials.password,
  };
  if (credentials.phone_number) {
    body.phone_number = credentials.phone_number;
  }
  return request("/dr/login", {
    method: "POST",
    body,
  });
}

export function findDoctorByPhone(phone) {
  return request(`/find-doctor?doctor_phone=${encodeURIComponent(phone)}`, {
    method: "GET",
  });
}

export function createGuestBooking(bookingData) {
  return request("/guest/guest-booking", {
    method: "POST",
    body: {
      patient_name: bookingData.patient_name,
      booking_type: "guest",
      doctor_name: bookingData.doctor_name,
      doctor_id: String(bookingData.doctor_id),
      patient_age: Number(bookingData.patient_age),
      booking_date: bookingData.booking_date,
      booking_time: bookingData.booking_time,
      patient_phone: bookingData.patient_phone,
    },
  });
}

export function registerUser(userData) {
  return request("/user/register", {
    method: "POST",
    body: {
      name: userData.name,
      email: userData.email,
      password: userData.password,
      phone_number: userData.phone_number || userData.phone,
      age: Number(userData.age),
    },
  });
}

export function loginUser(credentials) {
  const body = {
    email: credentials.email,
    password: credentials.password,
  };
  if (credentials.phone_number) {
    body.phone_number = credentials.phone_number;
  }
  return request("/user/login", {
    method: "POST",
    body,
  });
}

export function createUserBooking(bookingData) {
  return request("/user/booking", {
    method: "POST",
    body: {
      patient_name: bookingData.patient_name,
      booking_type: "user",
      doctor_name: bookingData.doctor_name,
      doctor_id: String(bookingData.doctor_id),
      patient_age: Number(bookingData.patient_age),
      booking_date: bookingData.booking_date,
      booking_time: bookingData.booking_time,
      patient_phone: bookingData.patient_phone,
    },
  });
}

export function findBookingsByPhone(patientPhone) {
  return request(`/user/booking?patient_phone=${encodeURIComponent(patientPhone)}`, {
    method: "GET",
  });
}

export function findBookingsByDoctorId(doctorId) {
  return request(`/user/booking?doctor_id=${encodeURIComponent(doctorId)}`, {
    method: "GET",
  });
}

export function findBookings(params = {}) {
  const query = new URLSearchParams();
  if (params.patient_phone) query.append("patient_phone", params.patient_phone);
  if (params.doctor_id) query.append("doctor_id", params.doctor_id);
  return request(`/user/booking?${query.toString()}`, {
    method: "GET",
  });
}

export function addPatientProfile(profileData) {
  return request("/user/profile", {
    method: "POST",
    body: {
      owner_email: profileData.owner_email,
      profile_name: profileData.profile_name,
      profile_age: Number(profileData.profile_age),
      profile_phone: profileData.profile_phone,
    },
  });
}

export function findProfilesByOwnerEmail(ownerEmail) {
  return request(`/user/profile?owner_email=${encodeURIComponent(ownerEmail)}`, {
    method: "GET",
  });
}
