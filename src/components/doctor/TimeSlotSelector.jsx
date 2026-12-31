import { useEffect, useId, useRef, useState } from "react";
import {
  coercePartsForHour,
  coercePartsForPeriod,
  formatDurationBetween,
  formatTimeParts,
  formatTimeRange,
  getAvailableHours,
  getAvailableMinutes,
  getAvailablePeriods,
  parseTimeRange,
  resolveEndAfterStart,
  timePartsToMinutes,
} from "../../utils/timeSlot";
import "../../styles/components/doctor/TimeSlotSelector.css";

const DEFAULT_FALLBACK_RANGE = "10:00 AM - 02:00 PM";

function scrollSelectedOption(container) {
  if (!container) return;
  const selectedButton = container.querySelector('[aria-selected="true"]');
  if (!selectedButton) return;
  const targetTop =
    selectedButton.offsetTop - container.clientHeight / 2 + selectedButton.offsetHeight / 2;
  container.scrollTop = Math.max(0, targetTop);
}

/**
 * Interactive 12-hour time-range selector with dedicated columns for valid Hours, Minutes, and AM/PM.
 */
export default function TimeSlotSelector({
  value = "",
  onChange,
  onRemove,
  removeLabel = "Remove",
  readOnly = false,
  disabled = false,
  defaultOpen = false,
  defaultRange = DEFAULT_FALLBACK_RANGE,
  openField: controlledOpenField,
  onOpenFieldChange,
  onClear,
  labelPrefix = "Time slot",
  emptyPlaceholder = "Select time",
  compact = false,
}) {
  const [internalOpenField, setInternalOpenField] = useState(() =>
    defaultOpen ? "start" : null
  );
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);
  const containerRef = useRef(null);
  const headingId = useId();

  const isControlled = controlledOpenField !== undefined;
  const activeField = isControlled ? controlledOpenField : internalOpenField;

  const setActiveField = (nextField) => {
    if (isControlled) {
      onOpenFieldChange?.(nextField);
    } else {
      setInternalOpenField(nextField);
    }
  };

  const parsedValue = parseTimeRange(value);
  const fallbackParsed =
    parseTimeRange(defaultRange) || parseTimeRange(DEFAULT_FALLBACK_RANGE);
  const hasRawUnparsedValue = Boolean(String(value || "").trim()) && !parsedValue;

  const workingRange = parsedValue || fallbackParsed;
  const startParts = workingRange.start;
  const endParts = resolveEndAfterStart(startParts, workingRange.end);
  const isValueSet = Boolean(parsedValue);

  const editingParts = activeField === "end" ? endParts : startParts;
  const editingRole = activeField === "end" ? "end" : "start";

  const availablePeriods = getAvailablePeriods({
    role: editingRole,
    startParts,
    currentMinute: editingParts.minute,
  });

  const activePeriod = availablePeriods.includes(editingParts.period)
    ? editingParts.period
    : availablePeriods[0] || "AM";

  const availableHours = getAvailableHours({
    role: editingRole,
    period: activePeriod,
    startParts,
    currentMinute: editingParts.minute,
  });

  const activeHour = availableHours.includes(editingParts.hour)
    ? editingParts.hour
    : availableHours[0] ?? 12;

  const availableMinutes = getAvailableMinutes({
    role: editingRole,
    period: activePeriod,
    hour: activeHour,
    startParts,
    currentMinute: editingParts.minute,
  });

  const activeMinute = availableMinutes.includes(editingParts.minute)
    ? editingParts.minute
    : availableMinutes[0] ?? 0;

  useEffect(() => {
    if (!activeField) return;
    scrollSelectedOption(hourListRef.current);
    scrollSelectedOption(minuteListRef.current);
  }, [activeField, activePeriod]);

  useEffect(() => {
    if (!activeField) return;
    function closeSelector() {
      if (isControlled) {
        onOpenFieldChange?.(null);
      } else {
        setInternalOpenField(null);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeSelector();
      }
    }
    function handleDocumentClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        closeSelector();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [activeField, isControlled, onOpenFieldChange]);

  function commitRange(nextStart, nextEnd) {
    const resolvedEnd = resolveEndAfterStart(
      nextStart,
      nextEnd,
      timePartsToMinutes(endParts) - timePartsToMinutes(startParts)
    );
    onChange?.(formatTimeRange(nextStart, resolvedEnd));
  }

  function handleSelectHour(hour) {
    if (disabled || readOnly) return;
    const coerced = coercePartsForHour({
      role: editingRole,
      nextHour: hour,
      currentParts: { ...editingParts, period: activePeriod },
      startParts,
    });
    if (editingRole === "start") {
      const previousDuration = Math.max(
        30,
        timePartsToMinutes(endParts) - timePartsToMinutes(startParts)
      );
      const nextEnd = resolveEndAfterStart(coerced, endParts, previousDuration);
      commitRange(coerced, nextEnd);
    } else {
      commitRange(startParts, coerced);
    }
  }

  function handleSelectMinute(minute) {
    if (disabled || readOnly) return;
    const nextParts = {
      hour: activeHour,
      minute,
      period: activePeriod,
    };
    if (editingRole === "start") {
      const previousDuration = Math.max(
        30,
        timePartsToMinutes(endParts) - timePartsToMinutes(startParts)
      );
      const nextEnd = resolveEndAfterStart(nextParts, endParts, previousDuration);
      commitRange(nextParts, nextEnd);
    } else {
      commitRange(startParts, nextParts);
    }
  }

  function handleSelectPeriod(period) {
    if (disabled || readOnly) return;
    const coerced = coercePartsForPeriod({
      role: editingRole,
      nextPeriod: period,
      currentParts: editingParts,
      startParts,
    });
    if (editingRole === "start") {
      const previousDuration = Math.max(
        30,
        timePartsToMinutes(endParts) - timePartsToMinutes(startParts)
      );
      const nextEnd = resolveEndAfterStart(coerced, endParts, previousDuration);
      commitRange(coerced, nextEnd);
    } else {
      commitRange(startParts, coerced);
    }
  }

  function handleTriggerClick(field) {
    if (disabled || readOnly) return;
    setActiveField(activeField === field ? null : field);
  }

  function handleDone() {
    if (!isValueSet) {
      commitRange(startParts, endParts);
    }
    setActiveField(null);
  }

  const durationText = formatDurationBetween(startParts, endParts);

  if (readOnly) {
    return (
      <div className={`ts-readonly-pill ${!value ? "is-empty" : ""}`}>
        <span className="ts-clock-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </span>
        {parsedValue ? (
          <span className="ts-readonly-range">
            <span>{formatTimeParts(startParts)}</span>
            <span className="ts-readonly-sep" aria-hidden="true">&ndash;</span>
            <span>{formatTimeParts(endParts)}</span>
          </span>
        ) : (
          <span>{hasRawUnparsedValue ? value : "No time slot configured"}</span>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`ts-selector ${compact ? "ts-compact" : ""} ${activeField ? "is-open" : ""}`}
    >
      <div className="ts-trigger-row">
        <div className="ts-triggers-pair">
          <button
            type="button"
            className={`ts-time-btn ${activeField === "start" ? "active" : ""} ${!isValueSet ? "is-unset" : ""}`}
            aria-expanded={activeField === "start"}
            aria-label={`${labelPrefix} start time${isValueSet ? `: ${formatTimeParts(startParts)}` : ""}`}
            disabled={disabled}
            onClick={() => handleTriggerClick("start")}
          >
            <span className="ts-btn-tag">From</span>
            <span className="ts-btn-val">
              {isValueSet ? formatTimeParts(startParts) : emptyPlaceholder}
            </span>
            <span className="ts-btn-chevron" aria-hidden="true">&#9662;</span>
          </button>

          <span className="ts-range-arrow" aria-hidden="true">&rarr;</span>

          <button
            type="button"
            className={`ts-time-btn ${activeField === "end" ? "active" : ""} ${!isValueSet ? "is-unset" : ""}`}
            aria-expanded={activeField === "end"}
            aria-label={`${labelPrefix} end time${isValueSet ? `: ${formatTimeParts(endParts)}` : ""}`}
            disabled={disabled}
            onClick={() => handleTriggerClick("end")}
          >
            <span className="ts-btn-tag">To</span>
            <span className="ts-btn-val">
              {isValueSet ? formatTimeParts(endParts) : emptyPlaceholder}
            </span>
            <span className="ts-btn-chevron" aria-hidden="true">&#9662;</span>
          </button>
        </div>

        <div className="ts-row-actions">
          {onClear && isValueSet && (
            <button
              type="button"
              className="ts-clear-btn"
              disabled={disabled}
              onClick={() => {
                setActiveField(null);
                onClear();
              }}
            >
              Clear
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              className="ts-remove-btn"
              disabled={disabled}
              aria-label={`Remove ${labelPrefix}`}
              onClick={onRemove}
            >
              {removeLabel}
            </button>
          )}
        </div>
      </div>

      {hasRawUnparsedValue && (
        <div className="ts-legacy-hint">
          Current saved value: <strong>{value}</strong>. Pick From and To columns to standardize with AM/PM.
        </div>
      )}

      {activeField && (
        <div
          className="ts-popover"
          role="dialog"
          aria-labelledby={headingId}
        >
          <div className="ts-popover-header">
            <div className="ts-field-tabs" role="tablist" aria-label="Select start or end time">
              <button
                type="button"
                role="tab"
                aria-selected={activeField === "start"}
                className={`ts-field-tab ${activeField === "start" ? "active" : ""}`}
                onClick={() => setActiveField("start")}
              >
                <span className="ts-tab-label">Start</span>
                <span className="ts-tab-time">{formatTimeParts(startParts)}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeField === "end"}
                className={`ts-field-tab ${activeField === "end" ? "active" : ""}`}
                onClick={() => setActiveField("end")}
              >
                <span className="ts-tab-label">End</span>
                <span className="ts-tab-time">{formatTimeParts(endParts)}</span>
              </button>
            </div>

            {durationText && (
              <span id={headingId} className="ts-duration-badge">
                {durationText}
              </span>
            )}
          </div>

          <div className="ts-columns-grid">
            <div className="ts-column">
              <div className="ts-column-title">Hour</div>
              <div
                ref={hourListRef}
                className="ts-column-list"
                role="listbox"
                aria-label={`${editingRole === "start" ? "Start" : "End"} hour`}
              >
                {availableHours.map((hour) => {
                  const isSelected = hour === activeHour;
                  return (
                    <button
                      key={hour}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ts-column-option ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectHour(hour)}
                    >
                      {String(hour).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ts-column">
              <div className="ts-column-title">Minute</div>
              <div
                ref={minuteListRef}
                className="ts-column-list"
                role="listbox"
                aria-label={`${editingRole === "start" ? "Start" : "End"} minute`}
              >
                {availableMinutes.map((minute) => {
                  const isSelected = minute === activeMinute;
                  return (
                    <button
                      key={minute}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ts-column-option ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectMinute(minute)}
                    >
                      {String(minute).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ts-column ts-column-period">
              <div className="ts-column-title">AM / PM</div>
              <div
                className="ts-column-list ts-period-list"
                role="listbox"
                aria-label={`${editingRole === "start" ? "Start" : "End"} AM or PM`}
              >
                {availablePeriods.map((period) => {
                  const isSelected = period === activePeriod;
                  return (
                    <button
                      key={period}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ts-column-option ts-period-option ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectPeriod(period)}
                    >
                      {period}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="ts-popover-footer">
            <span className="ts-popover-summary">
              {activeField === "end"
                ? `Showing times after ${formatTimeParts(startParts)}`
                : `Slot: ${formatTimeRange(startParts, endParts)}`}
            </span>
            <div className="ts-popover-actions">
              {activeField === "start" && (
                <button
                  type="button"
                  className="ts-btn-next"
                  onClick={() => setActiveField("end")}
                >
                  Set End Time &rarr;
                </button>
              )}
              <button
                type="button"
                className="ts-btn-done"
                onClick={handleDone}
              >
                {isValueSet ? "Done" : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
