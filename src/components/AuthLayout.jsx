import { useState } from "react";
import { Link } from "react-router-dom";
import Brand from "./Brand";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";
import "../styles/components/AuthLayout.css";

export function AuthField({ id, label, type = "text", action, ...props }) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";

  return (
    <div className="auth-group">
      <div className="auth-label">
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      <div className="auth-input">
        <Icon name={password ? "lock" : "mail"} />
        <input id={id} type={password && visible ? "text" : type} required {...props} />
        {password && (
          <button type="button" aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}>
            <Icon name={visible ? "hidden" : "eye"} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, icon = "stethoscope", wide, patient, children }) {
  return (
    <main className={`auth-page${wide ? " auth-wide" : ""}${patient ? " auth-patient" : ""}`}>
      <div className="auth-content">
        <header>
          <Link to="/home" aria-label="DrSmart home"><Brand /></Link>
          <ThemeToggle />
        </header>
        <section className="auth-body">
          <div className="auth-icon"><Icon name={icon} size={30} /></div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {children}
        </section>
        <footer>DrSmart by <Link to="/home">OpenHandStudio</Link></footer>
      </div>
      <div className="auth-illustration" aria-hidden="true" />
    </main>
  );
}
