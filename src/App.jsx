import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route, Outlet } from "react-router-dom";
import { doctorProfileStorageKey } from "./data/doctor/doctorProfile";
import { hasAccessToken } from "./api";
import DoctorLogin from "./pages/doctor/Login";

const Admin = lazy(() => import("./pages/Admin"));
const Home = lazy(() => import("./pages/Home"));
const Registration = lazy(() => import("./pages/doctor/Registration"));
const Dashboard = lazy(() => import("./pages/doctor/Dashboard"));
const Settings = lazy(() => import("./pages/doctor/Settings"));

function isDoctorSignedIn() {
  try {
    const profile = JSON.parse(window.localStorage.getItem(doctorProfileStorageKey));
    return Boolean(profile?.id && hasAccessToken("doctor"));
  } catch {
    return false;
  }
}

function DoctorRoutes() {
  return isDoctorSignedIn() ? <Outlet /> : <Navigate to="/Dr/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}>
        <Routes>
          <Route path="/" element={<DoctorLogin />} />
          <Route path="/home" element={<Home />} />
          <Route path="/admini" caseSensitive element={<Admin />} />
          <Route path="/Dr/login" element={<DoctorLogin />} />
          <Route path="/Dr/registration" element={<Registration />} />
          <Route element={<DoctorRoutes />}>
            <Route path="/Dr/dashboard" element={<Dashboard />} />
            <Route path="/Dr/queue" element={<Navigate to="/Dr/dashboard" replace />} />
            <Route path="/Dr/settings" element={<Settings />} />
          </Route>
          {/* Patient, guest and subscription pages remain disabled. */}
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
