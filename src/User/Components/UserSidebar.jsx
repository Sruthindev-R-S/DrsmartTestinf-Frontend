import { useLocation, useNavigate } from "react-router-dom";
import ThemeToggle from "../../client/components/ThemeToggle";
import { userProfileStorageKey } from "../data/profiles";
import { clearAccessToken } from "../../api";
import drsmartLogo from "../../../assets/drsmartlogo.jpeg";
import "./UserSidebar.css";

export default function UserSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  let user = null;
  try {
    user = JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null");
  } catch {
    user = null;
  }

  function handleSignOut() {
    window.localStorage.removeItem(userProfileStorageKey);
    clearAccessToken("user");
    navigate("/home");
  }

  return (
    <aside className="portal-sidebar" aria-label="Patient portal navigation">
      <div
        className="sidebar-brand-slot"
        onClick={() => navigate("/home")}
        role="button"
        tabIndex={0}
      >
        <img
          src={drsmartLogo}
          alt="Dr Smart"
          className="sidebar-brand-logo"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="sidebar-brand-text">
          <span className="sidebar-brand-name">Dr Smart</span>
          <span className="sidebar-brand-tag">Patient Portal</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/User/booking" ? "active" : ""}`}
          onClick={() => navigate("/User/booking")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Find Doctor</span>
        </button>

        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/User/profile" ? "active" : ""}`}
          onClick={() => navigate("/User/profile")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>Your Profile</span>
        </button>

        <button
          type="button"
          className={`sidebar-nav-item ${location.pathname === "/User/bookings" ? "active" : ""}`}
          onClick={() => navigate("/User/bookings")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>Your Bookings</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user-pill">
            <div className="user-avatar-mini">
              {user.name ? user.name.trim()[0].toUpperCase() : "U"}
            </div>
            <div className="user-mini-info">
              <strong className="user-mini-name">{user.name || "Patient"}</strong>
              <span className="user-mini-phone">{user.phone_number || user.phone || "Active"}</span>
            </div>
          </div>
        )}

        <div className="sidebar-actions-row">
          <ThemeToggle />
          <button
            type="button"
            className="sidebar-signout-btn"
            title="Sign out to home"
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