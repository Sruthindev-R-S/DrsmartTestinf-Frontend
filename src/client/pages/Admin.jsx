import { useState } from "react";
import { API_BASE_URL, request } from "../../api";
import "./Admin.css";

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

export default function Admin() {
  const [token, setToken] = useState("");
  const [doctors, setDoctors] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
    if (!window.confirm(`Approve ${doctor.name} (${doctor.email}) for login? This cannot be undone here.`)) return;
    run(async () => {
      const result = await adminRequest(`/doctors/${encodeURIComponent(doctor.id)}/approve`, { method: "PATCH" }, token);
      if (result.id !== doctor.id || result.status !== true) throw new Error("Approval not confirmed");
      setDoctors((list) => list.filter(({ id }) => id !== doctor.id));
      setNotice(`${doctor.name} approved.`);
    });
  }

  return (
    <main className="admin-page">
      <section className={token ? "admin-panel" : "admin-panel admin-login"}>
        <header>
          <strong>DrSmart</strong>
          {token && <button className="secondary" disabled={busy} onClick={() => signOut()}>Sign out</button>}
        </header>
        {error && <p role="alert">{error}</p>}
        {!token ? (
          <form onSubmit={login}>
            <h1>Administrator login</h1>
            <label>Email address<input type="email" name="email" autoComplete="username" required maxLength={254} /></label>
            <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
            <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        ) : (
          <>
            <div className="admin-heading">
              <h1>Pending doctors {doctors && <small>({doctors.length})</small>}</h1>
              <button className="secondary" disabled={busy} onClick={() => run(() => loadDoctors(token))}>Refresh</button>
            </div>
            <div role="status">{busy ? "Updating…" : notice}</div>
            {doctors?.length === 0 && <p>No doctors are pending approval.</p>}
            {doctors?.map((doctor) => (
              <article key={doctor.id}>
                <div>
                  <b>{doctor.name}</b> <small>#{doctor.id}</small>
                  <p>{doctor.email} · {doctor.verified ? "Email verified" : "Email unverified"}</p>
                  <p>Qualifications · {qualifications(doctor.medical_qualifications)}</p>
                </div>
                <button disabled={busy} onClick={() => approve(doctor)}>Approve</button>
              </article>
            ))}
          </>
        )}
      </section>
    </main>
  );
}
