import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout, { AuthField } from "../../components/AuthLayout";
import Icon from "../../components/Icon";
import { saveDoctorProfile } from "../../data/doctor/doctorProfile";
import { clearAccessToken, getDoctorProfile, forgotDoctorPassword, loginDoctor } from "../../api";

function ResetPassword({ email, onBack }) {
  const [address, setAddress] = useState(email);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function reset(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await forgotDoctorPassword(address.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || "Unable to send the email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={sent ? "Check your email" : "Reset password"} icon="lock"
      subtitle={sent ? `Use the new 8-digit password sent to ${address.trim()} to sign in.`
        : "Enter your registered email to receive a new 8-digit password."}>
      {error && <p className="dr-status-message error" role="alert">{error}</p>}
      {sent ? (
        <>
          <button className="btn btn-primary" onClick={() => onBack(address.trim())}>Sign in <Icon name="arrow" /></button>
          <div className="auth-switch"><button onClick={() => setSent(false)}>Send again</button></div>
        </>
      ) : (
        <form onSubmit={reset}>
          <AuthField id="forgot-email" label="Email address" type="email" maxLength={320}
            autoComplete="email" placeholder="Enter your email address"
            value={address} onChange={(e) => setAddress(e.target.value)} />
          <button className="btn btn-primary" disabled={busy}>{busy ? "Sending…" : "Send new password"}</button>
          <div className="auth-switch">
            <button type="button" disabled={busy} onClick={() => onBack()}>Back to sign in</button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

export default function DoctorLogin() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState(state?.email || "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reset, setReset] = useState(false);

  async function login(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await loginDoctor({ email: email.trim(), password });
      const doctor = response.doctor || response.user || response;
      if (doctor.verified === false) {
        clearAccessToken("doctor");
        setError("Verify your email during registration before signing in.");
        return;
      }
      const profile = await getDoctorProfile().catch(() => null);
      saveDoctorProfile(profile?.doctor ?? doctor);
      navigate("/Dr/dashboard");
    } catch (err) {
      setError(err.message || "Sign-in failed. Check your credentials.");
    } finally {
      setBusy(false);
    }
  }

  if (reset) {
    return <ResetPassword email={email} onBack={(address) => {
      if (address) setEmail(address);
      setPassword("");
      setError("");
      setReset(false);
    }} />;
  }

  return (
    <AuthLayout title="Doctor login" subtitle="Sign in to manage your bookings and clinic hours.">
      {error && <p className="dr-status-message error" role="alert">{error}</p>}
      {state?.verified && !error && (
        <p className="dr-status-message success" role="status">Email verified. You can sign in once your account is approved.</p>
      )}
      <form onSubmit={login}>
        <AuthField id="login-email" label="Email address" type="email" autoComplete="username"
          placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthField id="login-password" label="Password" type="password" autoComplete="current-password"
          placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)}
          action={<button type="button" onClick={() => setReset(true)} disabled={busy}>Forgot password?</button>} />
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"} <Icon name="arrow" />
        </button>
        <p className="auth-switch">New to DrSmart? <Link to="/Dr/registration">Register as a doctor</Link></p>
      </form>
    </AuthLayout>
  );
}
