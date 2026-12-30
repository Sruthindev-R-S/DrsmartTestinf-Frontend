export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
export const authTokenStorageKeys = {
  doctor: "drsmart-doctor-access-token",
  user: "drsmart-user-access-token",
};

function saveAccessToken(role, authResponse) {
  if (!authResponse?.accessToken) {
    throw new Error("Login response did not include an access token.");
  }

  window.localStorage.setItem(authTokenStorageKeys[role], JSON.stringify({
    accessToken: authResponse.accessToken,
    tokenType: authResponse.tokenType || "Bearer",
    expiresIn: authResponse.expiresIn || "1h",
  }));
}

export function clearAccessToken(role) {
  window.localStorage.removeItem(authTokenStorageKeys[role]);
}

export function hasAccessToken(role) {
  try {
    return Boolean(JSON.parse(window.localStorage.getItem(authTokenStorageKeys[role]) || "null")?.accessToken);
  } catch {
    return false;
  }
}

export async function request(path, options = {}, authRole = null) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    accept: "*/*",
    ...options.headers,
  };

  if (authRole) {
    let tokenData;
    try {
      tokenData = JSON.parse(window.localStorage.getItem(authTokenStorageKeys[authRole]) || "null");
    } catch {
      tokenData = null;
    }
    if (!tokenData?.accessToken) {
      throw new Error("Please sign in again to continue.");
    }
    headers.Authorization = `${tokenData.tokenType || "Bearer"} ${tokenData.accessToken}`;
  }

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

export function getDoctorProfile() {
  return request("/dr/profile", { method: "GET" }, "doctor");
}

export function updateDoctorProfile(profileChanges) {
  return request("/dr/profile", {
    method: "PATCH",
    body: profileChanges,
  }, "doctor");
}

function buildLeaveBody(leaveData = {}) {
  const body = {
    date: leaveData.date,
  };

  const normalizedTimes = Array.isArray(leaveData.times)
    ? leaveData.times.map((item) => String(item || "").trim()).filter(Boolean)
    : [];

  if (normalizedTimes.length > 0) {
    body.times = normalizedTimes;
  } else if (typeof leaveData.time === "string" && leaveData.time.trim()) {
    body.time = leaveData.time.trim();
  }

  return body;
}

export function getDoctorLeaves() {
  return request("/dr/leave", { method: "GET" }, "doctor");
}

export function setDoctorLeave(leaveData) {
  const body = buildLeaveBody(leaveData);
  if (typeof leaveData?.cancel_bookings === "boolean") {
    body.cancel_bookings = leaveData.cancel_bookings;
  }

  return request("/dr/leave", {
    method: "POST",
    body,
  }, "doctor");
}

export function removeDoctorLeave(leaveData) {
  const body = buildLeaveBody(leaveData);

  return request("/dr/leave", {
    method: "DELETE",
    body,
  }, "doctor");
}

export function getSubscriptionPlans() {
  return request("/dr/subscription/plans", {
    method: "GET",
  });
}

export function syncSubscriptionPlans() {
  return request("/dr/subscription/plans/sync", {
    method: "POST",
  }, "doctor");
}

export function getDoctorSubscription() {
  return request("/dr/subscription", {
    method: "GET",
  }, "doctor");
}

export function createDoctorSubscription(subscriptionData = {}) {
  const body = {
    plan: subscriptionData.plan,
  };

  if (subscriptionData.total_count !== undefined && subscriptionData.total_count !== null && subscriptionData.total_count !== "") {
    body.total_count = Number(subscriptionData.total_count);
  }
  if (typeof subscriptionData.customer_notify === "boolean") {
    body.customer_notify = subscriptionData.customer_notify;
  }

  return request("/dr/subscription", {
    method: "POST",
    body,
  }, "doctor");
}

export function verifyDoctorSubscription(verificationData) {
  return request("/dr/subscription/verify", {
    method: "POST",
    body: {
      razorpay_payment_id: verificationData.razorpay_payment_id,
      razorpay_subscription_id: verificationData.razorpay_subscription_id,
      razorpay_signature: verificationData.razorpay_signature,
    },
  }, "doctor");
}

export function cancelDoctorSubscription(options = {}) {
  const cancelAtCycleEnd = typeof options.cancel_at_cycle_end === "boolean"
    ? options.cancel_at_cycle_end
    : true;

  return request("/dr/subscription/cancel", {
    method: "POST",
    body: {
      cancel_at_cycle_end: cancelAtCycleEnd,
    },
  }, "doctor");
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
  }).then((response) => {
    saveAccessToken("doctor", response);
    return response;
  });
}

export function forgotDoctorPassword(email) {
  return request("/dr/forget-password", {
    method: "POST",
    body: {
      email: String(email || "").trim(),
    },
  });
}

export function changeDoctorPassword(passwordData = {}) {
  const body = {
    current_password: passwordData.current_password,
    new_password: passwordData.new_password,
  };

  if (
    passwordData.confirm_password !== undefined &&
    passwordData.confirm_password !== null &&
    passwordData.confirm_password !== ""
  ) {
    body.confirm_password = passwordData.confirm_password;
  }

  return request("/dr/change-password", {
    method: "POST",
    body,
  }, "doctor");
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
  }).then((response) => {
    saveAccessToken("user", response);
    return response;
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

export function findBookingsByPhone() {
  return request("/user/booking", {
    method: "GET",
  }, "user");
}

export function findBookingsByDoctorId() {
  return request("/user/booking", {
    method: "GET",
  }, "doctor");
}

export function findBookings(role) {
  if (role !== "doctor" && role !== "user") {
    throw new Error("A doctor or user role is required to fetch bookings.");
  }
  return request("/user/booking", {
    method: "GET",
  }, role);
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
