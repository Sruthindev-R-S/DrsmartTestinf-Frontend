import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import ThemeToggle from "../client/components/ThemeToggle";
import openhandLogo from "../../assets/openhandlogo.jpeg";
import "./Navbar.css";

export default function Navbar({
  logo = null,
  brandName = "OpenHandStudio",
  homeUrl = "/home",
  productLabel = "Products",
  // bookingLabel = "Book a appoinment",
  productUrl = "#products",
  // bookingUrl = "/guest-booking",
  onProductClick,
  // onBookingClick,
  showThemeToggle = true,
  className = "",
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 15);
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleProduct(e) {
    if (onProductClick) {
      e.preventDefault();
      onProductClick(e);
      setMobileMenuOpen(false);
      return;
    }

    if (productUrl.startsWith("#")) {
      e.preventDefault();
      setMobileMenuOpen(false);
      if (location.pathname !== homeUrl && location.pathname !== "/") {
        navigate(`${homeUrl}${productUrl}`);
      } else {
        const target = document.querySelector(productUrl);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }
    } else {
      setMobileMenuOpen(false);
      navigate(productUrl);
    }
  }

  // function handleBooking(e) {
  //   if (onBookingClick) {
  //     e.preventDefault();
  //     onBookingClick(e);
  //   } else {
  //     navigate(bookingUrl);
  //   }
  //   setMobileMenuOpen(false);
  // }

  return (
    <header className={`drsmart-navbar-header ${scrolled ? "navbar-scrolled" : ""} ${className}`.trim()}>
      <nav className="drsmart-navbar" aria-label="Main Navigation">
        <div className="navbar-logo-slot">
          <Link
            to={homeUrl}
            className="navbar-brand-link"
            aria-label={`${brandName} Home`}
            onClick={() => setMobileMenuOpen(false)}
          >
            {logo ? (
              <div className="navbar-custom-logo">{logo}</div>
            ) : (
              <div className="navbar-company-logo-wrap">
                <img
                  src={openhandLogo}
                  alt=""
                  className="navbar-company-logo-img"
                />
                <span className="navbar-company-name">{brandName}</span>
              </div>
            )}
          </Link>
        </div>

        <div className="navbar-actions-desktop">
          <button
            type="button"
            className="navbar-btn navbar-btn-link"
            onClick={handleProduct}
          >
            {productLabel}
          </button>

          {/* Client booking CTA commented out
          <button
            type="button"
            className="navbar-btn navbar-btn-cta"
            onClick={handleBooking}
          >
            <svg
              className="navbar-btn-icon"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{bookingLabel}</span>
          </button>
          */}

          {showThemeToggle && (
            <div className="navbar-theme-wrapper">
              <ThemeToggle />
            </div>
          )}
        </div>

        <button
          type="button"
          className="navbar-mobile-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
          <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
          <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="navbar-mobile-menu">
          <div className="navbar-mobile-items">
            <button
              type="button"
              className="navbar-mobile-btn navbar-btn-link"
              onClick={handleProduct}
            >
              {productLabel}
            </button>
            {/* Client booking CTA commented out
            <button
              type="button"
              className="navbar-mobile-btn navbar-btn-cta"
              onClick={handleBooking}
            >
              <svg
                className="navbar-btn-icon"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{bookingLabel}</span>
            </button>
            */}

            {showThemeToggle && (
              <div className="navbar-mobile-theme">
                <ThemeToggle />
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}