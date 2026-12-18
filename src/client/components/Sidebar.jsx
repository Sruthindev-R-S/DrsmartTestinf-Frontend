import { useLocation, useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import { doctorProfileStorageKey, getStoredDoctorProfile } from "../data/doctorProfile";
import { clearAccessToken } from "../../api";
import "../styles/DoctorPortal.css";

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  let doctor = null;
  try {
    doctor = getStoredDoctorProfile();
  } catch {
    doctor = null;
  }

  function handleSignOut() {
    window.localStorage.removeItem(doctorProfileStorageKey);
    clearAccessToken("doctor");
    navigate("/Dr/login");
  }

  return (
    <aside className="doctor-sidebar" aria-label="Doctor portal navigation">
      <div
        className="sidebar-brand-slot"
        onClick={() => navigate("/Dr/dashboard")}
        role="button"
        tabIndex={0}
      >
        <img
          src="/dr-smart-logo.svg"
          alt="Dr Smart"
          className="sidebar-brand-logo"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="sidebar-brand-text">
          <div className="sidebar-brand-name">Dr Smart</div>
          <div className="sidebar-brand-tag">Doctor & Clinic Portal</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/Dr/dashboard" ? "active" : ""}`}
          onClick={() => navigate("/Dr/dashboard")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>Bookings</span>
        </button>

        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/Dr/subscription" ? "active" : ""}`}
          onClick={() => navigate("/Dr/subscription")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
          <span>Subscription</span>
        </button>

        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/Dr/settings" ? "active" : ""}`}
          onClick={() => navigate("/Dr/settings")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Clinic Settings</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        {doctor && (
          <div className="sidebar-doctor-pill">
            <div className="doctor-avatar-mini">
              {doctor.name ? doctor.name.replace(/^Dr\.\s*/i, "").trim()[0]?.toUpperCase() || "D" : "D"}
            </div>
            <div className="doctor-mini-info">
              <span className="doctor-mini-name">{doctor.name}</span>
              <span className="doctor-mini-sub">{doctor.bookingNumber}</span>
            </div>
          </div>
        )}

        <div className="sidebar-actions-row">
          <ThemeToggle />
          <button
            type="button"
            className="sidebar-signout-btn"
            title="Sign out of clinic session"
            onClick={handleSignOut}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Exit</span>
          </button>
        </div>
      </div>
    </aside>
  );
}