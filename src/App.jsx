import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
// Subscription hidden until backend setup is ready
// import DoctorSubscription from "./client/pages/DoctorSubscription";
// import BookingPage from "./User/Pages/Booking";
// import UserProfile from "./User/Pages/UserProfile";
// import UserBookings from "./User/Pages/UserBookings";
import DrLogin from "./client/pages/DrLogin";
// import UserRegistration from "./User/Pages/User.Registration";
// import UserLogin from "./User/Pages/UserLogin";
// import { userProfileStorageKey } from "./User/data/profiles";
import { doctorProfileStorageKey } from "./client/data/doctorProfile";
import { hasAccessToken } from "./api";
import "./client/styles/theme.css";
// import GuestBooking from "./client/pages/Guest.Booking";

const Admin = lazy(() => import("./client/pages/Admin"));
const Dashboard = lazy(() => import("./client/pages/Dashboard"));
const QueuePage = lazy(() => import("./client/pages/Queue.page"));
const SettingsDr = lazy(() => import("./client/pages/Dr.Settings"));
const DrAdd = lazy(() => import("./client/pages/DrAdd"));
const Home = lazy(() => import("./Home"));

function ProtectedRoute({ children, storageKey = doctorProfileStorageKey }) {
  let isAuthenticated = false;

  try {
    const storedProfile = window.localStorage.getItem(storageKey);
    isAuthenticated = Boolean(storedProfile && JSON.parse(storedProfile)?.id && hasAccessToken("doctor"));
  } catch {
    isAuthenticated = false;
  }

  // return isAuthenticated ? children : <Navigate to={storageKey === userProfileStorageKey ? "/User/login" : "/Dr/login"} replace />;
  return isAuthenticated ? children : <Navigate to="/Dr/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <Routes>
          <Route path="/admini" caseSensitive element={<Admin />} />
          <Route path="/Dr/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          {/* Subscription route hidden until backend setup is ready */}
          {/* <Route path="/Dr/subscription" element={<ProtectedRoute><DoctorSubscription /></ProtectedRoute>} /> */}
          <Route path="/Dr/queue" element={<ProtectedRoute><QueuePage /></ProtectedRoute>} />
          <Route path="/Dr/settings" element={<ProtectedRoute><SettingsDr /></ProtectedRoute>} />
          {/* Client / Patient & Guest booking routes commented out */}
          {/* <Route path="/User/booking" element={<ProtectedRoute storageKey={userProfileStorageKey}><BookingPage /></ProtectedRoute>} /> */}
          {/* <Route path="/User/profile" element={<ProtectedRoute storageKey={userProfileStorageKey}><UserProfile /></ProtectedRoute>} /> */}
          {/* <Route path="/User/bookings" element={<ProtectedRoute storageKey={userProfileStorageKey}><UserBookings /></ProtectedRoute>} /> */}
          <Route path="/Dr/registration" element={<DrAdd />} />
          <Route path="/Dr/login" element={<DrLogin />} />
          {/* <Route path="/User/registration" element={<UserRegistration />} /> */}
          {/* <Route path="/User/login" element={<UserLogin />} /> */}
          {/* <Route path="/guest-booking" element={<GuestBooking />} /> */}
          {/* <Route path="/User/guest-booking" element={<GuestBooking />} /> */}
          <Route path="/" element={<DrLogin/>}/>
          <Route path="/home" element={<Home/>}/>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
