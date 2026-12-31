import "../../styles/components/doctor/UpdatePasswordModal.css";
import { useEffect, useState } from "react";
import { changeDoctorPassword } from "../../api";

const INITIAL_FORM_VALUES = {
  current: "",
  next: "",
  confirm: "",
};

const INITIAL_VISIBILITY = {
  current: false,
  next: false,
  confirm: false,
};

const PASSWORD_FIELDS = [
  {
    key: "current",
    id: "update-current-password",
    label: "Current Password",
    autoComplete: "current-password",
    placeholder: "Enter current password",
    autoFocus: true,
  },
  {
    key: "next",
    id: "update-new-password",
    label: "New Password",
    autoComplete: "new-password",
    placeholder: "Minimum 8 characters",
    minLength: 8,
  },
  {
    key: "confirm",
    id: "update-confirm-password",
    label: "Confirm New Password",
    autoComplete: "new-password",
    placeholder: "Re-enter new password",
    minLength: 8,
  },
];

/**
 * Modal dialog allowing an authenticated doctor to update their account password.
 */
export default function UpdatePasswordModal({ onClose, onSuccess }) {
  const [values, setValues] = useState(INITIAL_FORM_VALUES);
  const [showPasswords, setShowPasswords] = useState(INITIAL_VISIBILITY);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  function updateField(fieldKey, nextValue) {
    setValues((current) => ({ ...current, [fieldKey]: nextValue }));
  }

  function toggleVisibility(fieldKey) {
    setShowPasswords((current) => ({
      ...current,
      [fieldKey]: !current[fieldKey],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const { current: currentPassword, next: newPassword, confirm: confirmPassword } = values;

    if (!currentPassword) {
      setErrorMessage("Please enter your current password.");
      return;
    }
    if (currentPassword.length > 256) {
      setErrorMessage("Current password must be 256 characters or fewer.");
      return;
    }
    if (!newPassword || !newPassword.trim()) {
      setErrorMessage("New password cannot be empty or whitespace.");
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 256) {
      setErrorMessage("New password must be between 8 and 256 characters.");
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMessage("New password must be different from your current password.");
      return;
    }
    if (!confirmPassword) {
      setErrorMessage("Please confirm your new password.");
      return;
    }
    if (confirmPassword !== newPassword) {
      setErrorMessage("New password and confirmation do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await changeDoctorPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      const message = response?.message || "Password changed successfully";
      setValues(INITIAL_FORM_VALUES);
      setShowPasswords(INITIAL_VISIBILITY);
      setSuccessMessage(message);
      onSuccess?.(message);
    } catch (err) {
      setErrorMessage(err?.message || "Unable to update password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="portal-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose?.();
        }
      }}
    >
      <div
        className="portal-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-password-modal-title"
      >
        <div className="portal-modal-header">
          <div>
            <h2 id="update-password-modal-title" className="portal-modal-title">
              Update Password
            </h2>
            <p className="portal-modal-subtitle">
              Enter your current password and choose a new password of at least 8 characters.
            </p>
          </div>

          <button
            type="button"
            className="portal-modal-close"
            onClick={() => !isSubmitting && onClose?.()}
            disabled={isSubmitting}
            aria-label="Close update password dialog"
          >
            &times;
          </button>
        </div>

        {errorMessage && (
          <div className="dr-status-message error" role="alert">
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && !errorMessage && (
          <div className="dr-status-message success" role="status">
            <span>{successMessage}</span>
          </div>
        )}

        {successMessage ? (
          <div className="portal-modal-actions">
            <button
              type="button"
              className="btn-settings-save"
              onClick={() => onClose?.()}
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="portal-modal-form">
            {PASSWORD_FIELDS.map((field) => {
              const isVisible = showPasswords[field.key];
              const labelLower = field.label.toLowerCase();

              return (
                <div className="settings-group" key={field.key}>
                  <label htmlFor={field.id}>
                    {field.label} <span className="required-star">*</span>
                  </label>
                  <div className="password-input-wrap">
                    <input
                      id={field.id}
                      type={isVisible ? "text" : "password"}
                      autoComplete={field.autoComplete}
                      minLength={field.minLength}
                      maxLength={256}
                      placeholder={field.placeholder}
                      value={values[field.key]}
                      onChange={(event) => updateField(field.key, event.target.value)}
                      disabled={isSubmitting}
                      autoFocus={field.autoFocus}
                      required
                    />
                    <button
                      type="button"
                      className="btn-password-toggle"
                      onClick={() => toggleVisibility(field.key)}
                      aria-label={`${isVisible ? "Hide" : "Show"} ${labelLower}`}
                      aria-pressed={isVisible}
                      disabled={isSubmitting}
                    >
                      {isVisible ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="portal-modal-actions">
              <button
                type="button"
                className="btn-settings-edit"
                onClick={() => onClose?.()}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-settings-save"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating…" : "Update Password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
