import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDoctorProfile } from "../src/data/doctor/doctorProfile.js";
import { scheduleError, sessionOptions, sessionsOn } from "../src/data/doctor/doctorSchedule.js";

const am = "09:00 AM - 12:00 PM";
const pm = "02:00 PM - 05:00 PM";
const schedule = { Monday: [am, pm], Tuesday: [pm] };

test("the weekday map overrides flat summaries and survives a profile cache round trip", () => {
  const profile = normalizeDoctorProfile({
    schedule,
    consultation_time: [am, pm],
    available_days: ["Monday", "Tuesday", "Friday"],
  });
  assert.deepEqual(profile.workingDays, ["Monday", "Tuesday"]);
  const cached = normalizeDoctorProfile(JSON.parse(JSON.stringify(profile)));
  assert.deepEqual(sessionsOn(cached.schedule, "2027-01-04"), [am, pm]);
  assert.deepEqual(sessionsOn(cached.schedule, "2027-01-05"), [pm]);
  assert.deepEqual(sessionsOn(cached.schedule, "2027-01-06"), []);
  assert.deepEqual(normalizeDoctorProfile({ ...profile, schedule: {} }).workingDays, []);
});

test("legacy schedules repeat only across the selected weekdays", () => {
  const profile = normalizeDoctorProfile({ consultation_time: [am, pm].join(", "), available_days: ["Mon", "Wed"] });
  assert.deepEqual(profile.schedule, { Monday: [am, pm], Wednesday: [am, pm] });
  assert.notEqual(profile.schedule.Monday, profile.schedule.Wednesday);
});

test("schedule validity is checked separately for every day", () => {
  assert.equal(scheduleError(schedule), "");
  assert.equal(scheduleError({ Monday: [am, "12:00 PM - 02:00 PM"] }), "");
  assert.match(scheduleError({ Monday: [pm, "03:00 PM - 06:00 PM"] }), /Monday.*overlap/);
  assert.match(scheduleError({ Monday: ["4 - 6", pm] }), /Monday.*overlap/);
  assert.equal(scheduleError({ Monday: ["04:00 - 06:00", pm] }), "");
  assert.match(scheduleError({ Tuesday: [pm, pm] }), /Tuesday.*overlap/);
  assert.match(scheduleError({ Monday: ["invalid"] }), /Monday/);
  assert.match(scheduleError({ Monday: Array(25).fill(am) }), /24/);
  assert.match(scheduleError({ Monday: [] }), /Monday/);
  assert.ok(scheduleError({}, true));
  assert.equal(scheduleError({}), "");
});

test("dated filters preserve existing bookings without adding another day's sessions", () => {
  const old = "05:00 PM - 07:00 PM";
  assert.deepEqual(sessionOptions(schedule, "2027-01-05", [old, pm]), [pm, old]);
  assert.deepEqual(sessionOptions(schedule, "all", []), [am, pm]);
});

test("sessions sort by start time across noon, with unknown times last", () => {
  assert.deepEqual(
    sessionOptions({ Monday: [pm, am] }, "all", ["Unscheduled", "12:30 PM", "08:45", pm]),
    ["08:45", am, "12:30 PM", pm, "Unscheduled"],
  );
});
