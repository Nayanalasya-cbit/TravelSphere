import { Link } from "react-router-dom";
import { POPULAR, destinationPath } from "../utils/destinations";

function PopularPlaces() {
  return (
    <ul className="popular">
      {POPULAR.map((name) => (
        <li key={name}>
          <Link to={destinationPath(name)} className="sign">
            <span className="sign-inner">{name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default PopularPlaces;
