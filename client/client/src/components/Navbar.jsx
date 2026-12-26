import { NavLink } from "react-router-dom";
import Brand from "./Brand";

function Navbar() {
  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  return (
    <header className="navbar">
      <nav className="navbar-inner" aria-label="Main">
        <Brand />

        <div className="nav-links">
          <NavLink to="/dashboard">Home</NavLink>
          <NavLink to="/trips">My trips</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
