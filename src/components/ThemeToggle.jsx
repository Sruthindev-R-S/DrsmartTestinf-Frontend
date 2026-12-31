import { useState } from "react";
import Icon from "./Icon";

function readTheme() {
  try {
    return localStorage.getItem("drsmart-theme") === "dark";
  } catch {
    return false;
  }
}

const initialDark = readTheme();
document.documentElement.classList.toggle("dark-theme", initialDark);

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark-theme"));

  function toggle() {
    document.documentElement.classList.toggle("dark-theme", !dark);
    setDark(!dark);
    try {
      localStorage.setItem("drsmart-theme", dark ? "light" : "dark");
    } catch {
      // The selected theme still works for this visit.
    }
  }

  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
