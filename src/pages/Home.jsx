import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Brand from "../components/Brand";
import Icon from "../components/Icon";
import hospital from "../../assets/hospital.webp";
import doctors from "../../assets/doctors.webp";
import "../styles/Home.css";

export default function Home() {
  return (
    <div className="studio" id="top">
      <Navbar studio />
      <main>
        <section className="studio-hero">
          <div>
            <p className="studio-label">Independent technology studio</p>
            <h1>Better tools for <span>everyday care.</span></h1>
            <p>At OpenHandStudio, we build software that gives clinic teams more time for their patients.</p>
            <a className="btn btn-primary" href="#products">Explore DrSmart <Icon name="arrow" /></a>
          </div>
          <img src={hospital} alt="Illustration of a hillside hospital" />
        </section>

        <section className="studio-vision" id="vision">
          <div>
            <p className="studio-label">Our vision</p>
            <h2>Make useful technology feel human.</h2>
          </div>
          <p>We start with the people doing the work. From booking a visit to reviewing the day’s appointments, we want each step to feel clear and familiar.</p>
        </section>

        <section className="studio-product" id="products">
          <img src={doctors} alt="Two doctors reviewing a tablet together" loading="lazy" />
          <div>
            <Brand />
            <h2>One place to run your clinic.</h2>
            <p>Set consultation hours, review bookings and manage time off with DrSmart.</p>
            <Link className="btn btn-primary" to="/Dr/login">Open clinic portal <Icon name="arrow" /></Link>
          </div>
        </section>
      </main>
      <footer><span>© OpenHandStudio</span><a href="#top">Back to top ↑</a></footer>
    </div>
  );
}
