import { Link } from "react-router-dom";

function Brand() {
  const isLoggedIn = Boolean(localStorage.getItem("token"));

  return (
    <Link to={isLoggedIn ? "/dashboard" : "/"} className="brand">
      <img src="/favicon.svg" alt="" />
      <span>TravelSphere</span>
    </Link>
  );
}

export default Brand;
