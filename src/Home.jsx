import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();
  const visionRef = useRef(null);
  const productRef = useRef(null);

  function scrollTo(ref) {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="openh-home" id="top">
      <Navbar
        brandName="OpenHandStudio"
        productLabel="Our Vision"
        onProductClick={() => scrollTo(visionRef)}
      />

      <main>
        <section className="openh-hero" aria-labelledby="hero-title">
          <div className="openh-hero-pattern" aria-hidden="true" />
          <div className="openh-hero-content">
            <p className="openh-kicker">Independent technology studio</p>
            <div className="openh-hero-brand">
              <img src="/openhandstudio-mark.svg" alt="" />
              <h1 id="hero-title">OpenHandStudio</h1>
            </div>
            <p className="openh-hero-copy">
              We make thoughtful technology that helps essential services work better for everyone.
            </p>
            <button className="openh-text-action hero-action" type="button" onClick={() => scrollTo(productRef)}>
              Explore Dr Smart
              <span aria-hidden="true">&#8595;</span>
            </button>
          </div>
          <div className="openh-hero-caption">Technology with people at its centre</div>
        </section>

        <section className="openh-vision" id="vision" ref={visionRef} aria-labelledby="vision-title">
          <div className="openh-section-label">
            <span>01</span>
            <span>Our vision</span>
          </div>
          <div className="openh-vision-copy">
            <h2 id="vision-title">Make useful technology feel human.</h2>
            <div className="openh-vision-detail">
              <p>
                OpenHandStudio is built on a simple belief: technology should make everyday life clearer, more accessible, and less complicated. We create practical digital products around real needs, with care for the people who depend on them.
              </p>
              <p>
                Our vision is a world where good ideas become dependable tools: designed with purpose, made for people, and ready to make a meaningful difference.
              </p>
            </div>
          </div>
          <div className="openh-principles" aria-label="Studio principles">
            <div className="openh-principle"><span>01</span><strong>Start with people</strong></div>
            <div className="openh-principle"><span>02</span><strong>Solve real problems</strong></div>
            <div className="openh-principle"><span>03</span><strong>Keep progress accessible</strong></div>
          </div>
        </section>

        <section className="openh-product" id="products" ref={productRef} aria-labelledby="product-title">
          <div className="openh-product-index">
            <span className="openh-section-label"><span>02</span><span>Our product</span></span>
            <span className="openh-product-mark" aria-hidden="true">
              <svg viewBox="0 0 56 56" fill="none">
                <rect x="2" y="2" width="52" height="52" rx="15" fill="currentColor" />
                <path d="M28 14v28M14 28h28" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <div className="openh-product-copy">
            <p className="openh-product-byline">A healthcare product by OpenHandStudio</p>
            <h2 id="product-title">Dr Smart</h2>
            <p className="openh-product-description">
              A clearer way for clinics to organize bookings, consultation sessions, and patient queues. Dr Smart brings doctors and patients into one simple flow, so more attention can stay where it belongs: on care.
            </p>
            <button className="openh-text-action product-action" type="button" onClick={() => navigate("/Dr/login")}>
              Open the clinic portal
              <span aria-hidden="true">&#8594;</span>
            </button>
          </div>
          <div className="openh-product-meta">
            <span>Designed for clinic teams</span>
            <span>Built around better patient visits</span>
          </div>
        </section>
      </main>

      <footer className="openh-footer">
        <a className="openh-footer-brand" href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          OpenHandStudio
        </a>
        <p>Dr Smart is a product of OpenHandStudio.</p>
        <span>&copy; OpenHandStudio</span>
      </footer>
    </div>
  );
}