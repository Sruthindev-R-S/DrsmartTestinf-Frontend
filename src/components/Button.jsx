import "../styles/components/Button.css";

export default function BuildButton({ text, onClick, active = false, className = "" }) {
  const classes = ["build-button", active ? "active" : "", className].filter(Boolean).join(" ");
  return (
    <button className={classes} onClick={onClick}>
      {text}
    </button>
  );
}