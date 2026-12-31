import { parseSingleTime, parseTimeRange, timePartsToMinutes } from "../../utils/timeSlot.js";
import { getWeekdayFromIsoDate } from "../../utils/dateFormat.js";

export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const maxSessions = 24;

export function dayError(day, sessions) {
  if (!sessions.length) return `Add a session for ${day} or turn the day off.`;
  if (sessions.length > maxSessions) return `Choose at most ${maxSessions} sessions for ${day}.`;
  const ranges = sessions.map(parseTimeRange);
  if (ranges.some((range) => !range)) return `Choose valid start and end times for ${day}.`;
  ranges.sort((a, b) => timePartsToMinutes(a.start) - timePartsToMinutes(b.start));
  if (ranges.some((range, i) => i && timePartsToMinutes(range.start) < timePartsToMinutes(ranges[i - 1].end))) {
    return `${day} sessions overlap. Adjust the start or end times.`;
  }
  return "";
}

export function scheduleError(schedule, requireDay = false) {
  if (requireDay && !Object.keys(schedule).length) return "Select at least one clinic day.";
  for (const [day, sessions] of Object.entries(schedule)) {
    const error = dayError(day, sessions);
    if (error) return error;
  }
  return "";
}

export function sessionsOn(schedule, date) {
  return schedule?.[getWeekdayFromIsoDate(date)] ?? [];
}

// Retain older bookings even when the clinic has since changed its hours.
export function sessionOptions(schedule, date, bookedTimes) {
  const configured = date === "all" ? Object.values(schedule ?? {}).flat() : sessionsOn(schedule, date);
  const sessions = [...new Set([...configured, ...bookedTimes].filter(Boolean))];
  return sessions.map((time) => {
    const start = parseTimeRange(time)?.start ?? parseSingleTime(time);
    return { time, minutes: start ? timePartsToMinutes(start) : 1440 };
  }).sort((a, b) => a.minutes - b.minutes).map(({ time }) => time);
}
