import { Link, NavLink } from "react-router-dom";
import Brand from "./Brand";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";
import "../styles/components/PortalNav.css";

export default function PortalNav({ home, title, links, name, detail, onSignOut }) {
  const initial = name.replace(/^Dr\.?\s+/i, "").trim().charAt(0);
  return (
    <aside className="portal-nav">
      <Link to={home} className="portal-brand"><Brand /></Link>
      <nav aria-label={title}>
        <p>{title}</p>
        {links.map(([path, icon, text]) => (
          <NavLink key={path} to={path}><Icon name={icon} />{text}</NavLink>
        ))}
      </nav>
      <div className="portal-account">
        <span aria-hidden="true">{initial}</span>
        <div><strong>{name}</strong><small>{detail}</small></div>
      </div>
      <div className="portal-actions">
        <ThemeToggle />
        <button className="btn" onClick={onSignOut} title="Sign out" aria-label="Sign out">
          <Icon name="exit" size={18} /><span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
