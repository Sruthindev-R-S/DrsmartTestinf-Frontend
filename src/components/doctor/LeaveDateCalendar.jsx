import "../../styles/components/doctor/LeaveDateCalendar.css";
import { useState } from "react";
import {
  formatDateDisplay,
  getWeekdayFromIsoDate,
  isIsoDateValue,
} from "../../utils/dateFormat";

const CALENDAR_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseYearMonth(isoDate) {
  if (!isIsoDateValue(isoDate)) return null;
  const [year, month] = isoDate.split("-").map(Number);
  return { year, month: month - 1 };
}

function compareYearMonth(first, second) {
  return first.year !== second.year ? first.year - second.year : first.month - second.month;
}

function shiftYearMonth(current, deltaMonths) {
  const utc = new Date(Date.UTC(current.year, current.month + deltaMonths, 1));
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() };
}

/**
 * Interactive month calendar for choosing a leave date in DoctorLeaveManager.
 */
export default function LeaveDateCalendar({
  selectedDate = "",
  minDate,
  tomorrowDate,
  leaveDates = [],
  leaveSlots = [],
  availableDays = [],
  disabled = false,
  onSelectDate,
}) {
  const [fallbackMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const minYearMonth = parseYearMonth(minDate) || fallbackMonth;

  const [viewMonth, setViewMonth] = useState(
    () => parseYearMonth(selectedDate) || parseYearMonth(minDate) || fallbackMonth
  );

  const fullLeaveSet = new Set(leaveDates);
  const slotCountByDate = new Map();
  for (const slot of leaveSlots) {
    if (!slot?.date) continue;
    slotCountByDate.set(slot.date, (slotCountByDate.get(slot.date) || 0) + 1);
  }

  const firstDayUtc = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1));
  const leadingEmptyDays = firstDayUtc.getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewMonth.year, viewMonth.month + 1, 0)).getUTCDate();
  const canGoPrev = compareYearMonth(viewMonth, minYearMonth) > 0;

  function handleQuickSelect(targetIso) {
    const parsed = parseYearMonth(targetIso);
    if (parsed) {
      setViewMonth(parsed);
    }
    onSelectDate?.(targetIso);
  }

  return (
    <div className="leave-calendar" role="group" aria-label="Choose leave date">
      <div className="leave-calendar-toolbar">
        <div className="leave-calendar-nav">
          <button
            type="button"
            className="leave-cal-nav-btn"
            aria-label="Previous month"
            disabled={disabled || !canGoPrev}
            onClick={() => setViewMonth((current) => shiftYearMonth(current, -1))}
          >
            &lsaquo;
          </button>
          <span className="leave-calendar-month-label" aria-live="polite">
            {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
          </span>
          <button
            type="button"
            className="leave-cal-nav-btn"
            aria-label="Next month"
            disabled={disabled}
            onClick={() => setViewMonth((current) => shiftYearMonth(current, 1))}
          >
            &rsaquo;
          </button>
        </div>

        <div className="leave-quick-dates" role="group" aria-label="Quick date shortcuts">
          <button
            type="button"
            className={`leave-quick-btn ${selectedDate === minDate ? "active" : ""}`}
            onClick={() => handleQuickSelect(minDate)}
            disabled={disabled}
          >
            Today
          </button>
          {tomorrowDate && (
            <button
              type="button"
              className={`leave-quick-btn ${selectedDate === tomorrowDate ? "active" : ""}`}
              onClick={() => handleQuickSelect(tomorrowDate)}
              disabled={disabled}
            >
              Tomorrow
            </button>
          )}
        </div>
      </div>

      <div className="leave-calendar-weekdays" aria-hidden="true">
        {CALENDAR_WEEKDAYS.map((dayName) => (
          <span key={dayName} className="leave-calendar-weekday">
            {dayName}
          </span>
        ))}
      </div>

      <div className="leave-calendar-grid" role="grid" aria-label={`${MONTH_NAMES[viewMonth.month]} ${viewMonth.year}`}>
        {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
          <span key={`empty-${idx}`} className="leave-calendar-spacer" aria-hidden="true" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const isoDate = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
          const isPast = Boolean(minDate && isoDate < minDate);
          const isToday = isoDate === minDate;
          const isSelected = isoDate === selectedDate;
          const hasFullLeave = fullLeaveSet.has(isoDate);
          const slotCount = slotCountByDate.get(isoDate) || 0;
          const weekdayName = getWeekdayFromIsoDate(isoDate);
          const isOffDay = Boolean(
            availableDays.length > 0 && weekdayName && !availableDays.includes(weekdayName)
          );

          const statusParts = [];
          if (isToday) statusParts.push("Today");
          if (hasFullLeave) statusParts.push("Full day leave scheduled");
          else if (slotCount > 0) statusParts.push(`${slotCount} slot leave${slotCount === 1 ? "" : "s"}`);
          if (isOffDay) statusParts.push("Outside clinic days");

          const classNames = [
            "leave-cal-day",
            isToday ? "today" : "",
            isSelected ? "selected" : "",
            hasFullLeave ? "has-full-leave" : "",
            !hasFullLeave && slotCount > 0 ? "has-slot-leave" : "",
            isOffDay ? "off-day" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              key={isoDate}
              type="button"
              className={classNames}
              aria-pressed={isSelected}
              aria-label={`${formatDateDisplay(isoDate)}${weekdayName ? `, ${weekdayName}` : ""}${statusParts.length ? ` (${statusParts.join(", ")})` : ""}`}
              disabled={disabled || isPast}
              onClick={() => onSelectDate?.(isoDate)}
            >
              <span className="leave-cal-day-num">{dayNum}</span>
              {(hasFullLeave || slotCount > 0) && (
                <span
                  className={`leave-cal-dot ${hasFullLeave ? "full" : "slot"}`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="leave-calendar-legend" aria-hidden="true">
        <span className="leave-cal-legend-item">
          <span className="leave-cal-legend-swatch selected" />
          Selected
        </span>
        <span className="leave-cal-legend-item">
          <span className="leave-cal-legend-swatch full" />
          Full-day leave
        </span>
        <span className="leave-cal-legend-item">
          <span className="leave-cal-legend-swatch slot" />
          Slot leave
        </span>
        {availableDays.length > 0 && (
          <span className="leave-cal-legend-item">
            <span className="leave-cal-legend-swatch off" />
            Non-clinic day
          </span>
        )}
      </div>
    </div>
  );
}
