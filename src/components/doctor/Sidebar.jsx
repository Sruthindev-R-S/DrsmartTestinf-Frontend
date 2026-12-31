import { useNavigate } from "react-router-dom";
import { doctorProfileStorageKey, getStoredDoctorProfile } from "../../data/doctor/doctorProfile";
import { clearAccessToken } from "../../api";
import PortalNav from "../PortalNav";

const links = [
  ["/Dr/dashboard", "calendar", "Bookings"],
  ["/Dr/settings", "settings", "Clinic settings"],
];

export default function Sidebar() {
  const doctor = getStoredDoctorProfile();
  const navigate = useNavigate();

  function signOut() {
    localStorage.removeItem(doctorProfileStorageKey);
    clearAccessToken("doctor");
    navigate("/Dr/login", { replace: true });
  }

  return <PortalNav home="/Dr/dashboard" title="Doctor portal" links={links}
    name={doctor?.name || "Doctor"} detail={doctor?.bookingNumber} onSignOut={signOut} />;
}
