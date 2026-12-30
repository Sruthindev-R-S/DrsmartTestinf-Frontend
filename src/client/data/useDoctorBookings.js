import { useEffect, useState } from "react";
import { bookingsStorageKey } from "../../User/data/profiles";
import { findBookingsByDoctorId } from "../../api";

function readBookings() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(bookingsStorageKey) || "[]");
    return Array.isArray(saved) ? saved.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function belongsToDoctor(booking, id, number) {
  if (booking.doctor_id != null) return String(booking.doctor_id) === String(id);
  return String(booking.doctorId) === String(id) ||
    Boolean(number && (booking.doctorId === number || booking.booking_number === number));
}

export function useDoctorBookings({ id, bookingNumber }) {
  const [bookings, setBookings] = useState(() =>
    id ? readBookings().filter((booking) => belongsToDoctor(booking, id, bookingNumber)) : []
  );

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function refresh() {
      let list;
      try {
        const data = await findBookingsByDoctorId();
        list = Array.isArray(data) ? data : data?.bookings ?? data?.data;
      } catch (error) {
        if (error?.status !== 404) return;
        list = [];
      }
      if (!active || !Array.isArray(list)) return;
      setBookings(list);
      const others = readBookings().filter((booking) => !belongsToDoctor(booking, id, bookingNumber));
      try {
        window.localStorage.setItem(bookingsStorageKey, JSON.stringify([...list, ...others]));
      } catch {
        // Keep fresh results available when browser storage is unavailable.
      }
    }

    refresh();
    return () => { active = false; };
  }, [id, bookingNumber]);

  return bookings;
}
