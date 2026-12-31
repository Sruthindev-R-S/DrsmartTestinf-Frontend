import { useState } from "react";
import { API_BASE_URL, request } from "../api";
import Brand from "../components/Brand";
import Icon from "../components/Icon";
import "../styles/Admin.css";

const currentYear = new Date().getFullYear();

function secureEndpoint(url) {
  return url.protocol === "https:" ||
    (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
}

function adminRequest(path, options, token) {
  if (!secureEndpoint(window.location) || !secureEndpoint(new URL(API_BASE_URL, window.location.href))) {
    throw new Error("HTTPS required");
  }
  return request("/admin" + path, {
    ...options,
    cache: "no-store",
    redirect: "error",
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
}

function qualifications(value) {
  if (Array.isArray(value)) return value.map(qualifications).join(", ") || "Not provided";
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value || "Not provided");
}

function AdminLogin({ login, busy, error }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="admin-page admin-login">
      <div className="admin-access">
        <Brand />
        <form onSubmit={(event) => {
          setShowPassword(false);
          login(event);
        }}>
          <div className="admin-symbol"><Icon name="shield" size={30} /></div>
          <h1>Administrator login</h1>
          <p>Sign in to review doctor registrations.</p>
          {error && <p role="alert">{error}</p>}

          <label htmlFor="admin-email">Email address</label>
          <div className="admin-field">
            <Icon name="mail" />
            <input id="admin-email" type="email" name="email" placeholder="Enter your email address"
              autoComplete="username" required maxLength={254} disabled={busy} />
          </div>
          <label htmlFor="admin-password">Password</label>
          <div className="admin-field">
            <Icon name="lock" />
            <input id="admin-password" type={showPassword ? "text" : "password"} name="password"
              placeholder="Enter your password" autoComplete="current-password" required disabled={busy} />
            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)} disabled={busy}>
              <Icon name={showPassword ? "hidden" : "eye"} />
            </button>
          </div>
          <button type="submit" className="admin-primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"} <Icon name="arrow" />
          </button>
        </form>
        <footer>© {currentYear} DrSmart</footer>
      </div>
      <div className="admin-art" aria-hidden="true" />
    </main>
  );
}

function DoctorRow({ doctor, busy, onReview }) {
  const { name, email, verified, medical_qualifications: degrees } = doctor;
  return (
    <article className="admin-row">
      <div className="admin-doctor">
        <span className="admin-initial" aria-hidden="true">{name.replace(/^Dr\.?\s+/i, "").charAt(0)}</span>
        <div>
          <h2>{name} <small>#{doctor.id}</small></h2>
          <p>{email}</p>
        </div>
      </div>
      <p className="admin-degrees">{qualifications(degrees)}</p>
      <span className={verified ? "admin-verified" : "admin-unverified"}>
        <Icon name={verified ? "check" : "clock"} size={15} />
        {verified ? "Email verified" : "Email unverified"}
      </span>
      <button className="admin-primary" disabled={busy} onClick={() => onReview(doctor)}
        aria-label={`Approve ${name}`} aria-haspopup="dialog">
        <Icon name="check" size={17} />Approve
      </button>
    </article>
  );
}

function ApprovalDialog({ doctor, onClose }) {
  return (
    <dialog className="admin-confirm" aria-labelledby="approval-title" aria-describedby="approval-details"
      ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }}
      onClose={(event) => onClose(event.currentTarget.returnValue === "approve")}>
      <div className="admin-symbol"><Icon name="shield" size={30} /></div>
      <h2 id="approval-title">Approve doctor?</h2>
      <p id="approval-details">
        <strong>{doctor.name}</strong> ({doctor.email}) will be able to sign in.
        You can’t undo this approval here.
      </p>
      <form method="dialog">
        <button className="admin-secondary" value="cancel">Cancel</button>
        <button className="admin-primary" value="approve">Approve doctor</button>
      </form>
    </dialog>
  );
}

export default function Admin() {
  const [token, setToken] = useState("");
  const [doctors, setDoctors] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  function signOut(message = "") {
    setToken("");
    setDoctors(null);
    setNotice("");
    setError(message);
  }

  async function run(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        signOut(err.status === 403 ? "Administrator access required." : "Session expired. Sign in again.");
      } else if (err.status === 404) {
        setError("Doctor not found. Refresh the list.");
      } else if (err.status === 400) {
        setError("Invalid doctor ID. Refresh the list.");
      } else {
        setError("Could not update the list. Refresh to check the latest status.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function loadDoctors(accessToken) {
    const list = await adminRequest("/doctors/pending", {}, accessToken);
    if (!Array.isArray(list)) throw new Error("Invalid response");
    setDoctors(list);
  }

  function login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    form.elements.password.value = "";
    run(async () => {
      let result;
      try {
        result = await adminRequest("/login", { method: "POST", body: { email, password } });
        if (!result.accessToken || result.tokenType !== "Bearer") throw new Error("Invalid response");
      } catch (err) {
        if (err.status === 401) setError("Incorrect email or password.");
        else if (err.status === 400) setError("Enter a valid email address and password.");
        else if (err.message === "HTTPS required") setError("Use HTTPS to sign in outside localhost.");
        else setError("Sign-in unavailable. Try again.");
        return;
      }
      setToken(result.accessToken);
      await loadDoctors(result.accessToken);
    });
  }

  function approve(doctor) {
    run(async () => {
      const result = await adminRequest(`/doctors/${encodeURIComponent(doctor.id)}/approve`, { method: "PATCH" }, token);
      if (result.id !== doctor.id || result.status !== true) throw new Error("Approval not confirmed");
      setDoctors((list) => list.filter(({ id }) => id !== doctor.id));
      setNotice(`${doctor.name} approved.`);
    });
  }

  if (!token) return <AdminLogin login={login} busy={busy} error={error} />;

  return (
    <main className="admin-page admin-review">
      <header>
        <div className="admin-width">
          <Brand />
          <button className="admin-secondary" disabled={busy} onClick={() => signOut()}>
            <Icon name="exit" size={17} />Sign out
          </button>
        </div>
      </header>
      <section className="admin-width">
        <div className="admin-heading">
          <h1>Pending doctors {doctors && <small>{doctors.length}</small>}</h1>
          <button className="admin-secondary" disabled={busy} onClick={() => run(() => loadDoctors(token))}>
            <Icon name="refresh" size={17} />Refresh
          </button>
        </div>
        <p>Review each doctor’s details before granting access.</p>
        {error && <p role="alert">{error}</p>}
        <div role="status">{busy ? "Updating…" : notice}</div>

        {doctors?.length === 0 && (
          <div className="admin-empty">
            <div className="admin-symbol"><Icon name="shield" size={30} /></div>
            <h2>No doctors are pending approval.</h2>
          </div>
        )}
        {doctors?.length > 0 && (
          <div className="admin-list">
            <div className="admin-row admin-columns" aria-hidden="true">
              <span>Doctor</span><span>Qualifications</span><span>Email status</span><span>Action</span>
            </div>
            {doctors.map((doctor) => (
              <DoctorRow key={doctor.id} doctor={doctor} busy={busy} onReview={setSelectedDoctor} />
            ))}
          </div>
        )}
      </section>
      {selectedDoctor && (
        <ApprovalDialog doctor={selectedDoctor} onClose={(confirmed) => {
          if (confirmed) approve(selectedDoctor);
          setSelectedDoctor(null);
        }} />
      )}
    </main>
  );
}
