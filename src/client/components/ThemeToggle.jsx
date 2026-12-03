import { useState } from "react";
import "../styles/theme.css";

function getInitialTheme() {
  if (typeof window === "undefined") {
    return "light";
  }
  const theme = window.localStorage.getItem("drsmart-theme") || "light";
  document.documentElement.classList.toggle("dark-theme", theme === "dark");
  return theme;
}

export default function ThemeToggle({ standalone = false }) {
  const [theme, setTheme] = useState(getInitialTheme);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark-theme", nextTheme === "dark");
    window.localStorage.setItem("drsmart-theme", nextTheme);
    setTheme(nextTheme);
  }

  return (
    <button className={`theme-toggle${standalone ? " standalone-theme-toggle" : ""}`} type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
      <span className="theme-toggle-icon" aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}
