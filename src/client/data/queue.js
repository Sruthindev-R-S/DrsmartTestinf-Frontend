export function getSessionKey(time) {
  const value = String(time || "").toLowerCase().replace(/\s/g, "");
  if (value === "morning" || value === "afternoon") return value;
  const match = /^(\d{1,2})(?::[0-5]\d(?::[0-5]\d)?)?([ap])?m?(?:$|[-–])/.exec(value);
  if (!match) return "other";
  const hour = Number(match[1]);
  if (hour >= 9 && hour < 12 && match[2] !== "p") return "morning";
  if ([3, 4, 15, 16].includes(hour) && match[2] !== "a") return "afternoon";
  return "other";
}

export function toPatient(booking, index) {
  const date = booking.bookingDate || booking.booking_date || "";
  const time = booking.booking_time || booking.time || booking.slot_time;
  const session = getSessionKey(booking.session);
  const token = booking.token_number ? `#${booking.token_number}` : booking.token || `#${index + 1}`;
  return {
    key: booking.id != null ? `booking:${booking.id}` : JSON.stringify([date, booking.session, time, token]),
    date,
    time: time || booking.session || "Unscheduled",
    token,
    name: booking.profile?.name || booking.patient_name || booking.name || "Patient",
    session: session === "other" ? getSessionKey(time) : session,
  };
}
