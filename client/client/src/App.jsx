import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Dashboard from "./pages/Dashboard";
import Destination from "./pages/Destination";
import Explore from "./pages/Explore";
import ForgotPassword from "./pages/ForgotPassword";
import Guide from "./pages/Guide";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyTrips from "./pages/MyTrips";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import TripDetails from "./pages/TripDetails";
import { EditTrip, NewTrip } from "./pages/TripEditor";

function RequireLogin() {
  const { pathname, search } = useLocation();
  if (localStorage.getItem("token")) return <Outlet />;

  // After logging in, people land on the page they asked for.
  return <Navigate to="/login" replace state={{ from: `${pathname}${search}` }} />;
}

// Without this, a new page opens at the old page's scroll position.
function ScrollToTop() {
  const { pathname, state } = useLocation();
  const keepScroll = Boolean(state?.keepScroll); // tabs inside one page

  useEffect(() => {
    if (!keepScroll) window.scrollTo(0, 0);
  }, [pathname, keepScroll]);

  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route element={<RequireLogin />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/trips" element={<MyTrips />} />
            <Route path="/destinations/:slug" element={<Destination />} />
            <Route path="/guide/:place?/:tab?" element={<Guide />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/trips/new" element={<NewTrip />} />
            <Route path="/trips/:id" element={<TripDetails />} />
            <Route path="/trips/:id/edit" element={<EditTrip />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
