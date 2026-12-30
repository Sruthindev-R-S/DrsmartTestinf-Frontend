import test from "node:test";
import assert from "node:assert/strict";
import { getSessionKey, toPatient } from "../src/client/data/queue.js";

test("queue accepts single appointments and ranges", () => {
  for (const time of ["10:00 AM", "09:30:00", "9A - 12P", "11:59 am"]) {
    assert.equal(getSessionKey(time), "morning");
  }
  for (const time of ["3 PM", "15:00", "4:30 PM – 5 PM"]) {
    assert.equal(getSessionKey(time), "afternoon");
  }
  for (const time of ["10 PM", "3 AM", "12:00", "17:00", null]) {
    assert.equal(getSessionKey(time), "other");
  }
});

test("queue uses explicit sessions and falls back to appointment time", () => {
  const booking = { booking_time: "10:00 AM", session: "Afternoon" };
  assert.equal(toPatient(booking, 0).session, "afternoon");
  assert.equal(toPatient({ ...booking, session: "Clinic" }, 0).session, "morning");
});

test("daily tokens display identically but keep separate call states", () => {
  const first = { booking_date: "2026-12-06", token_number: 1 };
  const second = { ...first, booking_date: "2026-12-07" };
  assert.equal(toPatient(first, 0).token, toPatient(second, 1).token);
  assert.notEqual(toPatient(first, 0).key, toPatient(second, 1).key);
  assert.notEqual(toPatient({ ...first, id: 5 }, 0).key, toPatient({ ...first, id: 6 }, 1).key);
});
