import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();
  const [showProducts, setShowProducts] = useState(false);
  // const [activeTab, setActiveTab] = useState("all");
  const productsRef = useRef(null);

  function handleProductClick(e) {
    if (e) e.preventDefault();
    setShowProducts(true);
    setTimeout(() => {
      productsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  function handleToggleProducts() {
    setShowProducts((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          productsRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      }
      return next;
    });
  }

  return (
    <div className="home-page">
      <Navbar
        brandName="Noble Edge"
        onProductClick={handleProductClick}
      />

      <main>
        <section className="home-hero-section">
          <div className="home-hero-container">
            <h1 className="hero-title">
              Bridging the Gap Between <br />
              <span className="hero-highlight">Advanced Technology &amp; Everyday Life</span>
            </h1>

            <div className="company-story-card">
              <p className="company-main-text">
                <strong>Noble Edge</strong> is a technology-driven company founded with a simple vision: to make technology accessible and useful to everyone. Our aim is to bridge the gap between advanced technology and everyday life by developing innovative, practical, and affordable solutions that address real-world challenges. We believe technology should not be limited to a few but should empower people from all walks of life.
              </p>

              <blockquote className="company-quote-card">
                <div className="quote-mark" aria-hidden="true">&ldquo;</div>
                <p className="quote-text">
                  <strong>We don&apos;t just build technology; we build possibilities.</strong> Join us as we turn ideas into meaningful innovations and make technology work for everyone.
                </p>
              </blockquote>
            </div>

            <div className="hero-buttons">
              {/* Client booking CTA commented out
              <button
                type="button"
                className="btn-primary-lg"
                onClick={() => navigate("/guest-booking")}
              >
                Book an Appointment
              </button>
              */}
              <button
                type="button"
                className="btn-secondary-lg btn-product-toggle"
                onClick={handleToggleProducts}
                aria-expanded={showProducts}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                <span>{showProducts ? "Hide Products" : "Products"}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="home-pillars">
          <div className="pillars-container">
            <div className="pillar-card">
              <div className="pillar-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <h3>Accessible &amp; Useful</h3>
              <p>Making advanced solutions simple, approachable, and truly beneficial for daily life.</p>
            </div>

            <div className="pillar-card">
              <div className="pillar-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h3>Practical &amp; Affordable</h3>
              <p>Designing cost-effective, dependable solutions focused on solving real-world challenges.</p>
            </div>

            <div className="pillar-card">
              <div className="pillar-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3>Empowering Everyone</h3>
              <p>Empowering people across all walks of life by removing traditional technological barriers.</p>
            </div>

            <div className="pillar-card">
              <div className="pillar-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <h3>Meaningful Innovations</h3>
              <p>Turning visionary ideas into reliable possibilities that deliver tangible impact.</p>
            </div>
          </div>
        </section>

        {showProducts && (
          <section id="products" ref={productsRef} className="home-section-products animate-appear">
            <div className="section-container">
              <div className="section-header">
                <div className="section-header-top">
                  <span className="product-category-pill">Our Products</span>
                  <button
                    type="button"
                    className="btn-close-products"
                    onClick={() => setShowProducts(false)}
                    aria-label="Close products section"
                  >
                    &times; Close
                  </button>
                </div>
                <h2>Healthcare &amp; Scheduling Technology</h2>
                <p>
                  {/* Specialized, accessible solutions divided into two focused product divisions. */}
                  Specialized, accessible queue management technology for doctors and clinics.
                </p>

                {/* Product filter tabs commented out — only Doctor Queue Manager product is active
                <div className="product-tab-bar" role="tablist" aria-label="Product categories">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "all"}
                    className={`product-tab-btn ${activeTab === "all" ? "active" : ""}`}
                    onClick={() => setActiveTab("all")}
                  >
                    All Products
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "appointments"}
                    className={`product-tab-btn ${activeTab === "appointments" ? "active" : ""}`}
                    onClick={() => setActiveTab("appointments")}
                  >
                    Dr Appointments
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "booking-systems"}
                    className={`product-tab-btn ${activeTab === "booking-systems" ? "active" : ""}`}
                    onClick={() => setActiveTab("booking-systems")}
                  >
                    Booking Systems
                  </button>
                </div>
                */}
              </div>

              <div className="products-split-grid">
                {/* Client appointment product commented out
                {(activeTab === "all" || activeTab === "appointments") && (
                  <div className="product-division-card product-division-appointments">
                    <div className="division-header">
                      <div className="division-badge-wrap">
                        <span className="division-badge">Part 1</span>
                        <span className="division-tag">Doctor Consultations</span>
                      </div>
                      <div className="division-icon-badge" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                          <path d="M19 8v6M22 11h-6" />
                        </svg>
                      </div>
                    </div>

                    <h3 className="division-title">Dr Appointments</h3>
                    <p className="division-short-desc">Fast, direct doctor consultation scheduling.</p>

                    <ul className="division-quick-list">
                      <li>
                        <span className="quick-check" aria-hidden="true">✓</span>
                        <span>Verified doctor directory &amp; specialties</span>
                      </li>
                      <li>
                        <span className="quick-check" aria-hidden="true">✓</span>
                        <span>Instant consultation token reservation</span>
                      </li>
                      <li>
                        <span className="quick-check" aria-hidden="true">✓</span>
                        <span>Digital prescription &amp; visit records</span>
                      </li>
                    </ul>

                    <div className="division-footer">
                      <button
                        type="button"
                        className="btn-primary-lg division-cta-btn"
                        onClick={() => navigate("/guest-booking")}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span>Explore</span>
                      </button>
                    </div>
                  </div>
                )}
                */}

                <div className="product-division-card product-division-booking">
                  <div className="division-header">
                    <div className="division-badge-wrap">
                      {/* <span className="division-badge">Part 2</span> */}
                      <span className="division-tag">Smart Infrastructure</span>
                    </div>
                    <div className="division-icon-badge booking-icon-badge" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                        <line x1="8" y1="21" x2="16" y2="21" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                        <polyline points="7 9 10 12 17 6" />
                      </svg>
                    </div>
                  </div>

                  <h3 className="division-title">Doctor Queue Manager</h3>
                  <p className="division-short-desc">Intelligent queue &amp; clinic token automation.</p>

                  <ul className="division-quick-list">
                    <li>
                      <span className="quick-check" aria-hidden="true">✓</span>
                      <span>Live virtual queue &amp; token tracking</span>
                    </li>
                    <li>
                      <span className="quick-check" aria-hidden="true">✓</span>
                      <span>Automated clinic patient calling</span>
                    </li>
                    <li>
                      <span className="quick-check" aria-hidden="true">✓</span>
                      <span>Wait-time reduction &amp; walk-in flow</span>
                    </li>
                  </ul>

                  <div className="division-footer">
                    <button
                      type="button"
                      className="btn-secondary-lg division-cta-btn"
                      onClick={() => navigate("/Dr/login")}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <polyline points="10 17 15 12 10 7" />
                        <line x1="15" y1="12" x2="3" y2="12" />
                      </svg>
                      <span>Explore</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}