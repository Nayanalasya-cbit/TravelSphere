import { Link } from "react-router-dom";
import Brand from "../components/Brand";

function NotFound() {
  return (
    <main className="page">
      <title>Page not found | TravelSphere</title>
      <Brand />
      <div className="page-header" style={{ marginTop: 40 }}>
        <h1>This road doesn&apos;t go anywhere</h1>
      </div>
      <p>The page doesn&apos;t exist, or the link is old.</p>
      <p>
        <Link to="/">Go to the start page</Link>
      </p>
    </main>
  );
}

export default NotFound;
