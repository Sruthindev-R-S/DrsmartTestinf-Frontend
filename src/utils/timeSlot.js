export const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const MINUTES_STEP_5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
export const PERIODS = ["AM", "PM"];

export const MAX_START_MINUTES = 23 * 60 + 50; // 11:50 PM
export const MAX_END_MINUTES = 23 * 60 + 55; // 11:55 PM

/**
 * Convert 12-hour parts ({ hour, minute, period }) into minutes since midnight (0..1439).
 */
export function timePartsToMinutes({ hour, minute, period }) {
  const normalizedPeriod = String(period || "AM").toUpperCase() === "PM" ? "PM" : "AM";
  const parsedHour = Number(hour);
  const parsedMinute = Number(minute) || 0;
  const hour24 =
    normalizedPeriod === "AM"
      ? parsedHour === 12
        ? 0
        : parsedHour
      : parsedHour === 12
      ? 12
      : parsedHour + 12;
  return hour24 * 60 + parsedMinute;
}

/**
 * Convert minutes since midnight (0..1439) back into 12-hour parts.
 */
export function minutesToTimeParts(totalMinutes) {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
  const hour24 = Math.floor(clamped / 60);
  const minute = clamped % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return { hour, minute, period };
}

/**
 * Format 12-hour parts as "HH:MM AM/PM".
 */
export function formatTimeParts({ hour, minute, period }) {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const pp = String(period || "AM").toUpperCase() === "PM" ? "PM" : "AM";
  return `${hh}:${mm} ${pp}`;
}

/**
 * Format a start/end pair as "HH:MM AM/PM - HH:MM AM/PM".
 */
export function formatTimeRange(startParts, endParts) {
  return `${formatTimeParts(startParts)} - ${formatTimeParts(endParts)}`;
}

/**
 * Format a human-readable duration label for two time parts (e.g. "4h", "3h 30m").
 */
export function formatDurationBetween(startParts, endParts) {
  const diff = timePartsToMinutes(endParts) - timePartsToMinutes(startParts);
  if (diff <= 0) return "";
  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

/**
 * Parse a single clock time (12h or 24h) into { hour, minute, period, hasExplicitPeriod }.
 */
export function parseSingleTime(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;

  const match = text.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM|A|P)?$/i);
  if (!match) return null;

  const rawHour = Number(match[1]);
  const rawMinute = match[2] !== undefined ? Number(match[2]) : 0;
  const rawMeridiem = match[3] ? match[3].toUpperCase() : "";

  if (!Number.isInteger(rawHour) || !Number.isInteger(rawMinute) || rawMinute < 0 || rawMinute > 59) {
    return null;
  }

  if (rawMeridiem) {
    if (rawHour < 1 || rawHour > 12) return null;
    const period = rawMeridiem.startsWith("P") ? "PM" : "AM";
    return { hour: rawHour, minute: rawMinute, period, hasExplicitPeriod: true };
  }

  if (rawHour < 0 || rawHour > 23) return null;
  const period = rawHour >= 12 ? "PM" : "AM";
  const hour = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return { hour, minute: rawMinute, period, hasExplicitPeriod: false };
}

/**
 * Parse a time range string like "10:00 AM - 02:00 PM" or "09:00 - 12:00" into { start, end }.
 */
export function parseTimeRange(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;

  const parts = text.split(/\s*(?:-|–|—|\bto\b)\s*/i);
  if (parts.length !== 2) return null;

  const startParsed = parseSingleTime(parts[0]);
  const endParsed = parseSingleTime(parts[1]);
  if (!startParsed || !endParsed) return null;

  let start = {
    hour: startParsed.hour,
    minute: startParsed.minute,
    period: startParsed.period,
  };
  let end = {
    hour: endParsed.hour,
    minute: endParsed.minute,
    period: endParsed.period,
  };

  // Match the API's legacy clinic shorthand: "4 - 6" is afternoon, "04:00 - 06:00" is morning.
  if (!startParsed.hasExplicitPeriod && !endParsed.hasExplicitPeriod &&
      /^[1-6](?::|$)/.test(parts[0]) && end.period === "AM" && end.hour !== 12) {
    start = { ...start, period: "PM" };
    end = { ...end, period: "PM" };
  }

  // Infer PM for short/24h-ambiguous spans like "10 - 2" or "09:00 - 05:00"
  if (!endParsed.hasExplicitPeriod && timePartsToMinutes(end) <= timePartsToMinutes(start)) {
    if (end.period === "AM" && end.hour !== 12) {
      end = { ...end, period: "PM" };
    }
  }

  if (timePartsToMinutes(end) <= timePartsToMinutes(start)) {
    return null;
  }

  return { start, end };
}

/**
 * Return only valid minute values for the given field, hour, and period.
 */
export function getAvailableMinutes({ role, period, hour, startParts, currentMinute }) {
  const candidates = [...MINUTES_STEP_5];
  if (
    Number.isInteger(currentMinute) &&
    currentMinute >= 0 &&
    currentMinute <= 59 &&
    !candidates.includes(currentMinute)
  ) {
    candidates.push(currentMinute);
    candidates.sort((a, b) => a - b);
  }

  if (role === "start") {
    return candidates.filter((minute) => {
      const total = timePartsToMinutes({ hour, minute, period });
      // Ensure at least 11:55 PM remains strictly later for End Time.
      return total < MAX_END_MINUTES;
    });
  }

  if (role === "end" && startParts) {
    const startTotal = timePartsToMinutes(startParts);
    return candidates.filter(
      (minute) => timePartsToMinutes({ hour, minute, period }) > startTotal
    );
  }

  return candidates;
}

/**
 * Return only valid 12-hour values for the given field and period.
 */
export function getAvailableHours({ role, period, startParts, currentMinute }) {
  return HOURS_12.filter(
    (hour) =>
      getAvailableMinutes({ role, period, hour, startParts, currentMinute }).length > 0
  );
}

/**
 * Return only valid periods ("AM" / "PM") for the given field.
 */
export function getAvailablePeriods({ role, startParts, currentMinute }) {
  return PERIODS.filter(
    (period) =>
      getAvailableHours({ role, period, startParts, currentMinute }).length > 0
  );
}

/**
 * Snap/adjust a candidate time inside a chosen period so it remains valid for the role.
 */
export function coercePartsForPeriod({ role, nextPeriod, currentParts, startParts }) {
  const hours = getAvailableHours({
    role,
    period: nextPeriod,
    startParts,
    currentMinute: currentParts.minute,
  });

  if (hours.length === 0) return currentParts;

  if (hours.includes(currentParts.hour)) {
    const minsForSameHour = getAvailableMinutes({
      role,
      period: nextPeriod,
      hour: currentParts.hour,
      startParts,
      currentMinute: currentParts.minute,
    });
    if (minsForSameHour.includes(currentParts.minute)) {
      return { hour: currentParts.hour, minute: currentParts.minute, period: nextPeriod };
    }
  }

  // Prefer keeping the selected minute in an available hour if possible (e.g. :00 when toggling AM/PM).
  const hourSupportingSameMinute = hours.find((hour) =>
    getAvailableMinutes({
      role,
      period: nextPeriod,
      hour,
      startParts,
      currentMinute: currentParts.minute,
    }).includes(currentParts.minute)
  );

  if (hourSupportingSameMinute !== undefined) {
    return {
      hour: hourSupportingSameMinute,
      minute: currentParts.minute,
      period: nextPeriod,
    };
  }

  const chosenHour = hours[0];
  const chosenMinutes = getAvailableMinutes({
    role,
    period: nextPeriod,
    hour: chosenHour,
    startParts,
    currentMinute: currentParts.minute,
  });

  return {
    hour: chosenHour,
    minute: chosenMinutes[0] ?? 0,
    period: nextPeriod,
  };
}

/**
 * Snap/adjust a candidate time when changing hour so minute stays valid.
 */
export function coercePartsForHour({ role, nextHour, currentParts, startParts }) {
  const minutes = getAvailableMinutes({
    role,
    period: currentParts.period,
    hour: nextHour,
    startParts,
    currentMinute: currentParts.minute,
  });

  if (minutes.length === 0) return currentParts;

  const chosenMinute = minutes.includes(currentParts.minute)
    ? currentParts.minute
    : minutes[0];

  return {
    hour: nextHour,
    minute: chosenMinute,
    period: currentParts.period,
  };
}

/**
 * Ensure End Time stays strictly after Start Time (preserving duration where possible).
 */
export function resolveEndAfterStart(startParts, currentEndParts, preferredDurationMinutes = 180) {
  const startMinutes = timePartsToMinutes(startParts);
  const currentEndMinutes = currentEndParts ? timePartsToMinutes(currentEndParts) : -1;

  if (currentEndMinutes > startMinutes) {
    return currentEndParts;
  }

  const duration = preferredDurationMinutes > 0 ? preferredDurationMinutes : 180;
  let candidateMinutes = Math.min(MAX_END_MINUTES, startMinutes + duration);
  if (candidateMinutes <= startMinutes) {
    candidateMinutes = Math.min(MAX_END_MINUTES, startMinutes + 5);
  }
  // Align to 5-min step if needed while staying strictly after startMinutes.
  const remainder = candidateMinutes % 5;
  if (remainder !== 0) {
    const roundedUp = Math.min(MAX_END_MINUTES, candidateMinutes + (5 - remainder));
    candidateMinutes = roundedUp > startMinutes ? roundedUp : MAX_END_MINUTES;
  }

  return minutesToTimeParts(candidateMinutes);
}

/**
 * Suggest a sensible default range for a newly added consultation session slot.
 */
export function getNextSuggestedTimeRange(existingRanges = []) {
  const parsedRanges = existingRanges
    .map(parseTimeRange)
    .filter(Boolean);

  if (parsedRanges.length === 0) {
    return "09:00 AM - 12:00 PM";
  }

  const latestEndMinutes = Math.max(
    ...parsedRanges.map((range) => timePartsToMinutes(range.end))
  );

  // Typical clinic break of 2 hours after morning slot, or 1 hour after later slots.
  const candidateStart = latestEndMinutes <= 12 * 60 ? 14 * 60 : latestEndMinutes + 60;
  if (candidateStart <= 20 * 60) {
    const candidateEnd = Math.min(MAX_END_MINUTES, candidateStart + 3 * 60);
    if (candidateEnd > candidateStart) {
      return formatTimeRange(
        minutesToTimeParts(candidateStart),
        minutesToTimeParts(candidateEnd)
      );
    }
  }

  if (latestEndMinutes + 30 <= MAX_START_MINUTES) {
    const fallbackStart = latestEndMinutes + 30;
    const fallbackEnd = Math.min(MAX_END_MINUTES, fallbackStart + 60);
    return formatTimeRange(
      minutesToTimeParts(fallbackStart),
      minutesToTimeParts(fallbackEnd)
    );
  }

  return "04:00 PM - 07:00 PM";
}
