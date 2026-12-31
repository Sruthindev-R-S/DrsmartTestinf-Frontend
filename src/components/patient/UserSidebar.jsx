import { useNavigate } from "react-router-dom";
import { getStoredUserProfile, userProfileStorageKey } from "../../data/patient/profiles";
import { clearAccessToken } from "../../api";
import PortalNav from "../PortalNav";
import "../../styles/patient/Layout.css";

const links = [
  ["/User/booking", "search", "Find doctor"],
  ["/User/profile", "profile", "Profile"],
  ["/User/bookings", "calendar", "Bookings"],
];

export default function UserSidebar() {
  const navigate = useNavigate();
  const user = getStoredUserProfile();

  function signOut() {
    localStorage.removeItem(userProfileStorageKey);
    clearAccessToken("user");
    navigate("/home", { replace: true });
  }

  return <PortalNav home="/home" title="Patient portal" links={links}
    name={user?.name || "Patient"} detail={user?.phone_number || user?.phone} onSignOut={signOut} />;
}
