import { useRef, useState } from "react";
import { dayError, maxSessions, weekdays } from "../../data/doctor/doctorSchedule";
import { getNextSuggestedTimeRange } from "../../utils/timeSlot";
import TimeSlotSelector from "./TimeSlotSelector";
import "../../styles/components/doctor/WeeklySchedule.css";

export default function WeeklySchedule({ schedule, onChange, readOnly = false, disabled = false }) {
  const [picker, setPicker] = useState(null);
  const removedDays = useRef({});
  const days = weekdays.filter((day) => schedule[day]);

  function updateDay(day, sessions) {
    const next = { ...schedule };
    if (sessions.length) next[day] = sessions;
    else delete next[day];
    onChange(next);
  }

  function toggleDay(day) {
    setPicker(null);
    if (schedule[day]) {
      removedDays.current[day] = schedule[day];
      updateDay(day, []);
    } else {
      updateDay(day, removedDays.current[day] ?? [getNextSuggestedTimeRange()]);
    }
  }

  return (
    <section className="weekly-schedule" aria-label="Weekly clinic schedule">
      <h3>Weekly clinic schedule</h3>
      {!readOnly && (
        <>
          <p>Select clinic days, then set the session times for each day.</p>
          <div className="weekly-days" role="group" aria-label="Clinic days">
            {weekdays.map((day) => (
              <button key={day} type="button" aria-label={day} aria-pressed={Boolean(schedule[day])}
                disabled={disabled} onClick={() => toggleDay(day)}>
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        </>
      )}
      {!days.length && <p>No clinic days selected.</p>}
      {days.map((day) => {
        const sessions = schedule[day];
        const error = !readOnly && dayError(day, sessions);
        return (
          <div className="weekly-day" key={day} role="group" aria-label={day + " sessions"}>
            <div className="weekly-day-header">
              <strong>{day}</strong>
              {!readOnly && (
                <button type="button" disabled={disabled || sessions.length >= maxSessions}
                  aria-label={`Add session for ${day}`} onClick={() => {
                    updateDay(day, [...sessions, getNextSuggestedTimeRange(sessions)]);
                    setPicker({ day, index: sessions.length, field: "start" });
                  }}>
                  + Add session
                </button>
              )}
            </div>
            <div className={readOnly ? "weekly-summary" : "weekly-times"}>
              {sessions.map((time, index) => {
                const active = picker?.day === day && picker.index === index;
                return (
                  <TimeSlotSelector key={index} value={time} readOnly={readOnly} disabled={disabled}
                    labelPrefix={`${day} session ${index + 1}`}
                    openField={active ? picker.field : null}
                    onOpenFieldChange={(field) => setPicker((current) => {
                      if (field) return { day, index, field };
                      return current?.day === day && current.index === index ? null : current;
                    })}
                    onChange={(value) => updateDay(day, sessions.map((item, i) => i === index ? value : item))}
                    onRemove={sessions.length > 1 ? () => {
                      setPicker(null);
                      updateDay(day, sessions.filter((_, i) => i !== index));
                    } : undefined}
                  />
                );
              })}
              {readOnly && !sessions.length && <p>No sessions configured.</p>}
            </div>
            {error && <p className="weekly-error" role="alert">{error}</p>}
          </div>
        );
      })}
    </section>
  );
}
