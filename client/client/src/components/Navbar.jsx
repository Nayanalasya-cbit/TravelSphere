import { Link } from "react-router-dom";

const linkStyle = {
  color: "white",
  textDecoration: "none",
  marginRight: "20px",
};

function Navbar() {
  return (
    <nav
      style={{
        background: "#2563eb",
        padding: "15px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <h2 style={{ color: "white" }}>
        TravelSphere 🌍
      </h2>

      <div>
        <Link to="/dashboard" style={linkStyle}>
          Dashboard
        </Link>

        <Link to="/profile" style={linkStyle}>
          Profile
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;
