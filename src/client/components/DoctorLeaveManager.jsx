import { useState } from "react";
import { removeDoctorLeave, setDoctorLeave } from "../../api";
import {
  addDaysToIsoDate,
  formatDateDisplay,
  getTodayIsoDate,
  getWeekdayFromIsoDate,
  isIsoDateValue,
} from "../../utils/dateFormat";

const MAX_SLOTS_PER_REQUEST = 24;

function groupLeavesByDate(leaveDates, leaveSlots) {
  const byDate = new Map();

  for (const rawDate of leaveDates) {
    const date = String(rawDate || "").trim();
    if (!date) continue;
    const existing = byDate.get(date) || { date, isFullDay: false, slots: [] };
    existing.isFullDay = true;
    byDate.set(date, existing);
  }

  for (const slot of leaveSlots) {
    if (!slot || typeof slot !== "object") continue;
    const date = String(slot.date || "").trim();
    const time = String(slot.time || "").trim();
    if (!date || !time) continue;
    const existing = byDate.get(date) || { date, isFullDay: false, slots: [] };
    if (!existing.slots.includes(time)) {
      existing.slots.push(time);
    }
    byDate.set(date, existing);
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function buildBookingFeedback(response, cancelBookings) {
  const parts = [];
  if (cancelBookings && typeof response?.cancelled_bookings_count === "number") {
    const count = response.cancelled_bookings_count;
    parts.push(
      count === 0
        ? "No existing bookings were affected."
        : `${count} existing patient booking${count === 1 ? "" : "s"} cancelled.`
    );
  } else if (!cancelBookings) {
    parts.push("Existing bookings were kept; new bookings are blocked.");
  }

  if (Array.isArray(response?.cancelled_times) && response.cancelled_times.length > 0) {
    parts.push(`Slots: ${response.cancelled_times.join(", ")}.`);
  }

  return parts.join(" ");
}

/**
 * Interactive doctor leave scheduler for full-day and time-slot leaves via /dr/leave.
 */
export default function DoctorLeaveManager({
  leaveDates = [],
  leaveSlots = [],
  consultationTimes = [],
  availableDays = [],
  isLoading = false,
  loadError = "",
  onRefreshLeaves,
  onLeavesUpdated,
}) {
  const [selectedDate, setSelectedDate] = useState("");
  const [scope, setScope] = useState("date");
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [customSlots, setCustomSlots] = useState([]);
  const [customSlotInput, setCustomSlotInput] = useState("");
  const [cancelBookings, setCancelBookings] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingKey, setRemovingKey] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusDetails, setStatusDetails] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const todayIso = getTodayIsoDate();
  const tomorrowIso = addDaysToIsoDate(todayIso, 1);
  const activeConfiguredSelections = selectedSlots.filter((slot) => consultationTimes.includes(slot));
  const selectedWeekday = isIsoDateValue(selectedDate) ? getWeekdayFromIsoDate(selectedDate) : "";
  const isOutsideRegularDays = Boolean(
    selectedWeekday && availableDays.length > 0 && !availableDays.includes(selectedWeekday)
  );
  const hasFullDayLeaveOnSelected = Boolean(selectedDate && leaveDates.includes(selectedDate));
  const existingSlotsOnSelected = selectedDate
    ? leaveSlots.filter((slot) => slot.date === selectedDate).map((slot) => slot.time)
    : [];

  const groupedLeaves = groupLeavesByDate(leaveDates, leaveSlots);

  function clearFeedback() {
    setErrorMessage("");
    setStatusMessage("");
    setStatusDetails("");
  }

  function handleDateChange(value) {
    clearFeedback();
    setSelectedDate(value);
  }

  function toggleConfiguredSlot(slot) {
    clearFeedback();
    setSelectedSlots((current) =>
      current.includes(slot) ? current.filter((item) => item !== slot) : [...current, slot]
    );
  }

  function handleAddCustomSlot() {
    clearFeedback();
    const candidates = customSlotInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    const nextSelected = [...activeConfiguredSelections];
    const nextCustom = [...customSlots];

    for (const candidate of candidates) {
      if (consultationTimes.includes(candidate)) {
        if (!nextSelected.includes(candidate)) {
          nextSelected.push(candidate);
        }
      } else if (!nextCustom.includes(candidate)) {
        nextCustom.push(candidate);
      }
    }

    const total = new Set([...nextSelected, ...nextCustom]).size;
    if (total > MAX_SLOTS_PER_REQUEST) {
      setErrorMessage(`You can select at most ${MAX_SLOTS_PER_REQUEST} time slots in one request.`);
      return;
    }

    setSelectedSlots(nextSelected);
    setCustomSlots(nextCustom);
    setCustomSlotInput("");
  }

  function removeCustomSlot(slotToRemove) {
    clearFeedback();
    setCustomSlots((current) => current.filter((item) => item !== slotToRemove));
  }

  function collectPendingSlots() {
    const combined = [...activeConfiguredSelections, ...customSlots];
    if (customSlotInput.trim()) {
      const typed = customSlotInput
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      combined.push(...typed);
    }
    return [...new Set(combined)];
  }

  async function handleSubmitLeave(event) {
    event.preventDefault();
    clearFeedback();

    if (!isIsoDateValue(selectedDate)) {
      setErrorMessage("Select a valid leave date in YYYY-MM-DD format.");
      return;
    }

    if (selectedDate < todayIso) {
      setErrorMessage("Leave date must be today or a future date.");
      return;
    }

    const payload = {
      date: selectedDate,
      cancel_bookings: cancelBookings,
    };

    if (scope === "time_slot") {
      const slotsToCancel = collectPendingSlots();
      if (slotsToCancel.length === 0) {
        setErrorMessage("Select at least one consultation slot or enter a time period (e.g. 10:00 AM - 02:00 PM or 12 - 2).");
        return;
      }
      if (slotsToCancel.length > MAX_SLOTS_PER_REQUEST) {
        setErrorMessage(`You can cancel at most ${MAX_SLOTS_PER_REQUEST} time slots in one request.`);
        return;
      }
      if (slotsToCancel.length === 1) {
        payload.time = slotsToCancel[0];
      } else {
        payload.times = slotsToCancel;
      }
    }

    setIsSubmitting(true);
    try {
      const response = await setDoctorLeave(payload);
      const nextLeaveDates = Array.isArray(response?.leave_dates) ? response.leave_dates : leaveDates;
      const nextLeaveSlots = Array.isArray(response?.leave_slots) ? response.leave_slots : leaveSlots;
      onLeavesUpdated?.({
        leave_dates: nextLeaveDates,
        leave_slots: nextLeaveSlots,
      });

      setSelectedSlots([]);
      setCustomSlots([]);
      setCustomSlotInput("");
      setStatusMessage(response?.message || `Leave set for ${formatDateDisplay(selectedDate)}.`);
      setStatusDetails(buildBookingFeedback(response, cancelBookings));
    } catch (requestError) {
      setErrorMessage(requestError?.message || "Unable to set doctor leave.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemoveLeave({ date, time, actionKey }) {
    clearFeedback();
    setRemovingKey(actionKey);

    try {
      const payload = time ? { date, time } : { date };
      const response = await removeDoctorLeave(payload);
      const nextLeaveDates = Array.isArray(response?.leave_dates) ? response.leave_dates : leaveDates;
      const nextLeaveSlots = Array.isArray(response?.leave_slots) ? response.leave_slots : leaveSlots;
      onLeavesUpdated?.({
        leave_dates: nextLeaveDates,
        leave_slots: nextLeaveSlots,
      });

      setStatusMessage(response?.message || `Leave removed for ${formatDateDisplay(date)}.`);
      if (Array.isArray(response?.restored_times) && response.restored_times.length > 0) {
        setStatusDetails(`Reopened slots: ${response.restored_times.join(", ")}.`);
      }
    } catch (requestError) {
      setErrorMessage(requestError?.message || "Unable to remove leave.");
      if (requestError?.status === 404 && onRefreshLeaves) {
        onRefreshLeaves();
      }
    } finally {
      setRemovingKey(null);
    }
  }

  const isBusy = isSubmitting || Boolean(removingKey);

  return (
    <section
      id="leave-management"
      className="doc-settings-card leave-management-card"
      aria-labelledby="leave-management-title"
    >
      <div className="leave-card-header">
        <div>
          <h2 id="leave-management-title" className="settings-section-title">
            Doctor Leave &amp; Schedule Exceptions
          </h2>
          <p className="settings-section-desc">
            Mark full-day leaves or block specific consultation slots. Reopen dates or single sessions anytime.
          </p>
        </div>

        <div className="leave-header-meta">
          <span className="leave-count-pill">
            {leaveDates.length} full day{leaveDates.length === 1 ? "" : "s"} · {leaveSlots.length} slot leave{leaveSlots.length === 1 ? "" : "s"}
          </span>
          {onRefreshLeaves && (
            <button
              type="button"
              className="btn-leave-refresh"
              onClick={() => {
                clearFeedback();
                onRefreshLeaves();
              }}
              disabled={isLoading || isBusy}
            >
              {isLoading ? "Syncing…" : "Refresh"}
            </button>
          )}
        </div>
      </div>

      {availableDays.length > 0 && (
        <div className="leave-regular-days-bar">
          <span className="leave-regular-label">Clinic days:</span>
          <div className="leave-regular-chips">
            {availableDays.map((day) => (
              <span key={day} className="leave-regular-chip">
                {day}
              </span>
            ))}
          </div>
        </div>
      )}

      {loadError && (
        <div className="dr-status-message error" role="alert">
          <span>{loadError}</span>
        </div>
      )}
      {errorMessage && (
        <div className="dr-status-message error" role="alert">
          <span>{errorMessage}</span>
        </div>
      )}
      {statusMessage && !errorMessage && (
        <div className="dr-status-message success" role="status">
          <div>
            <div>{statusMessage}</div>
            {statusDetails && <div className="leave-status-details">{statusDetails}</div>}
          </div>
        </div>
      )}

      <div className="leave-layout-grid">
        <form className="leave-form-panel" onSubmit={handleSubmitLeave}>
          <h3 className="leave-panel-heading">Set Leave</h3>

          <div className="settings-group">
            <label htmlFor="leave-date-input">Leave Date</label>
            <div className="leave-date-row">
              <input
                id="leave-date-input"
                type="date"
                min={todayIso}
                value={selectedDate}
                onChange={(event) => handleDateChange(event.target.value)}
                disabled={isBusy}
                required
              />
              <div className="leave-quick-dates" role="group" aria-label="Quick date shortcuts">
                <button
                  type="button"
                  className={`leave-quick-btn ${selectedDate === todayIso ? "active" : ""}`}
                  onClick={() => handleDateChange(todayIso)}
                  disabled={isBusy}
                >
                  Today
                </button>
                <button
                  type="button"
                  className={`leave-quick-btn ${selectedDate === tomorrowIso ? "active" : ""}`}
                  onClick={() => handleDateChange(tomorrowIso)}
                  disabled={isBusy}
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {selectedDate && isIsoDateValue(selectedDate) && (
              <div className="leave-date-hints">
                <span className="leave-date-formatted">
                  Selected: <strong>{selectedWeekday}, {formatDateDisplay(selectedDate)}</strong> ({selectedDate})
                </span>
                {isOutsideRegularDays && (
                  <span className="leave-hint-warning">
                    Note: {selectedWeekday} is outside your configured regular clinic days.
                  </span>
                )}
                {hasFullDayLeaveOnSelected && (
                  <span className="leave-hint-info">
                    This date already has a full-day leave.
                  </span>
                )}
                {!hasFullDayLeaveOnSelected && existingSlotsOnSelected.length > 0 && (
                  <span className="leave-hint-info">
                    Currently on leave for: {existingSlotsOnSelected.join(", ")}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="settings-group">
            <span className="leave-field-label">Leave Scope</span>
            <div className="leave-scope-switch" role="group" aria-label="Leave scope">
              <button
                type="button"
                className={`leave-scope-btn ${scope === "date" ? "active" : ""}`}
                aria-pressed={scope === "date"}
                onClick={() => {
                  clearFeedback();
                  setScope("date");
                }}
                disabled={isBusy}
              >
                <span className="leave-scope-title">Full Day</span>
                <span className="leave-scope-sub">Cancel entire date</span>
              </button>
              <button
                type="button"
                className={`leave-scope-btn ${scope === "time_slot" ? "active" : ""}`}
                aria-pressed={scope === "time_slot"}
                onClick={() => {
                  clearFeedback();
                  setScope("time_slot");
                }}
                disabled={isBusy}
              >
                <span className="leave-scope-title">Specific Time Slot(s)</span>
                <span className="leave-scope-sub">Keep other sessions open</span>
              </button>
            </div>
          </div>

          {scope === "time_slot" && (
            <div className="leave-slots-builder">
              {consultationTimes.length > 0 ? (
                <div className="settings-group">
                  <span className="leave-field-label">Configured Consultation Sessions</span>
                  <div className="leave-slot-pills">
                    {consultationTimes.map((slot) => {
                      const isChecked = activeConfiguredSelections.includes(slot);
                      const alreadyOnLeave = hasFullDayLeaveOnSelected || existingSlotsOnSelected.includes(slot);
                      return (
                        <button
                          type="button"
                          key={slot}
                          className={`leave-slot-pill ${isChecked ? "selected" : ""}`}
                          aria-pressed={isChecked}
                          onClick={() => toggleConfiguredSlot(slot)}
                          disabled={isBusy}
                        >
                          <span>{slot}</span>
                          {alreadyOnLeave && <span className="leave-slot-tag">On leave</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="leave-empty-sessions-hint">
                  No preset consultation slots found. Enter a time period below (e.g. 10:00 AM - 02:00 PM or 12 - 2).
                </p>
              )}

              <div className="settings-group">
                <label htmlFor="custom-leave-slot">
                  {consultationTimes.length > 0 ? "Or Add Custom Time Period (Optional)" : "Time Period"}
                </label>
                <div className="slot-input-row">
                  <input
                    id="custom-leave-slot"
                    type="text"
                    placeholder="e.g. 10:00 AM - 02:00 PM or 12 - 2"
                    value={customSlotInput}
                    onChange={(event) => {
                      clearFeedback();
                      setCustomSlotInput(event.target.value);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && customSlotInput.trim()) {
                        event.preventDefault();
                        handleAddCustomSlot();
                      }
                    }}
                    disabled={isBusy}
                  />
                  <button
                    type="button"
                    className="btn-add-slot"
                    onClick={handleAddCustomSlot}
                    disabled={isBusy || !customSlotInput.trim()}
                  >
                    + Add
                  </button>
                </div>
                <span className="leave-field-helper">
                  Short spans matching your sessions (like &ldquo;10 - 2&rdquo;) normalize automatically. Up to {MAX_SLOTS_PER_REQUEST} slots.
                </span>

                {customSlots.length > 0 && (
                  <div className="leave-custom-chips">
                    {customSlots.map((slot) => (
                      <span key={slot} className="leave-custom-chip">
                        <span>{slot}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${slot}`}
                          onClick={() => removeCustomSlot(slot)}
                          disabled={isBusy}
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <label className="leave-cancel-toggle">
            <input
              type="checkbox"
              checked={cancelBookings}
              onChange={(event) => {
                clearFeedback();
                setCancelBookings(event.target.checked);
              }}
              disabled={isBusy}
            />
            <div>
              <span className="leave-cancel-title">Cancel existing patient bookings</span>
              <span className="leave-cancel-desc">
                {cancelBookings
                  ? "Overlapping appointments will be cancelled and WhatsApp patients notified if configured."
                  : "Existing appointments stay booked; only new bookings are blocked."}
              </span>
            </div>
          </label>

          <div className="leave-form-actions">
            <button
              type="submit"
              className="btn-settings-save"
              disabled={isBusy || isLoading}
            >
              {isSubmitting
                ? "Setting Leave…"
                : scope === "date"
                ? "Set Full-Day Leave"
                : "Set Slot Leave"}
            </button>
          </div>
        </form>

        <div className="leave-list-panel">
          <h3 className="leave-panel-heading">Scheduled Leaves</h3>

          {isLoading && groupedLeaves.length === 0 ? (
            <div className="leave-empty-state" role="status">
              Loading scheduled leaves…
            </div>
          ) : groupedLeaves.length === 0 ? (
            <div className="leave-empty-state">
              No active leaves scheduled. Patients can book on all your configured clinic days and consultation slots.
            </div>
          ) : (
            <div className="leave-schedule-list">
              {groupedLeaves.map((entry) => {
                const weekday = getWeekdayFromIsoDate(entry.date);
                const formatted = formatDateDisplay(entry.date);
                const isPast = entry.date < todayIso;
                const fullDayKey = `date:${entry.date}`;

                return (
                  <article key={entry.date} className="leave-date-card">
                    <div className="leave-date-card-top">
                      <div>
                        <div className="leave-date-card-title">
                          <strong>{formatted}</strong>
                          {weekday && <span> · {weekday}</span>}
                          {isPast && <span className="leave-past-badge">Past</span>}
                        </div>
                        <div className="leave-date-card-badges">
                          {entry.isFullDay ? (
                            <span className="leave-type-badge full-day">Full Day Leave</span>
                          ) : (
                            <span className="leave-type-badge slot-only">
                              {entry.slots.length} Time Slot{entry.slots.length === 1 ? "" : "s"} on Leave
                            </span>
                          )}
                          <span className="leave-iso-code">{entry.date}</span>
                        </div>
                      </div>

                      {(entry.isFullDay || entry.slots.length > 1) && (
                        <button
                          type="button"
                          className="btn-reopen-day"
                          disabled={isBusy}
                          onClick={() =>
                            handleRemoveLeave({
                              date: entry.date,
                              actionKey: fullDayKey,
                            })
                          }
                        >
                          {removingKey === fullDayKey
                            ? "Reopening…"
                            : entry.isFullDay
                            ? "Reopen Full Day"
                            : "Reopen All Slots"}
                        </button>
                      )}
                    </div>

                    {entry.isFullDay && consultationTimes.length > 1 && (
                      <div className="leave-reopen-single-wrap">
                        <span className="leave-reopen-single-label">
                          Reopen a single session (keeps remaining sessions on leave):
                        </span>
                        <div className="leave-reopen-single-chips">
                          {consultationTimes.map((slot) => {
                            const reopenKey = `reopen-one:${entry.date}::${slot}`;
                            return (
                              <button
                                type="button"
                                key={reopenKey}
                                className="btn-reopen-slot-chip"
                                disabled={isBusy}
                                onClick={() =>
                                  handleRemoveLeave({
                                    date: entry.date,
                                    time: slot,
                                    actionKey: reopenKey,
                                  })
                                }
                              >
                                {removingKey === reopenKey ? "Reopening…" : `Reopen ${slot}`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {entry.slots.length > 0 && (
                      <ul className="leave-slot-items">
                        {entry.slots.map((slotTime) => {
                          const slotKey = `slot:${entry.date}::${slotTime}`;
                          return (
                            <li key={slotKey} className="leave-slot-item">
                              <span className="leave-slot-item-time">{slotTime}</span>
                              <button
                                type="button"
                                className="btn-reopen-slot"
                                aria-label={`Reopen ${slotTime} on ${formatted}`}
                                disabled={isBusy}
                                onClick={() =>
                                  handleRemoveLeave({
                                    date: entry.date,
                                    time: slotTime,
                                    actionKey: slotKey,
                                  })
                                }
                              >
                                {removingKey === slotKey ? "Reopening…" : "Reopen"}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
