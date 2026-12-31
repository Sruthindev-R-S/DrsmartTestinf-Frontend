import { Link } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import openhandLogo from "../../assets/openhandlogo.jpeg";
import "../styles/components/Navbar.css";

export default function Navbar({ studio = false }) {
  return (
    <header className="studio-nav">
      <nav aria-label="Main navigation">
        <Link to="/home" className="studio-name">
          <img src={openhandLogo} alt="" width="38" height="38" />
          OpenHandStudio
        </Link>
        {studio && <a href="#vision">Our vision</a>}
        {studio && <a href="#products">DrSmart</a>}
        <ThemeToggle />
        <Link className="btn btn-primary" to="/Dr/login">Doctor login</Link>
      </nav>
    </header>
  );
}
