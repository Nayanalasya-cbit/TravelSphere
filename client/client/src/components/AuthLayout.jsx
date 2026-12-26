import Brand from "./Brand";
import "../pages/Auth.css";

// Shared frame for login, sign-up and password reset.
function AuthLayout({ title, intro, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-side">
        <div className="sign">
          <div className="sign-inner">
            <p className="auth-sign-title">Places checked on a real map</p>
            <p>Days arranged to cut the travel between stops.</p>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <title>{`${title} | TravelSphere`}</title>
        <Brand />
        <h1>{title}</h1>
        {intro && <p className="muted">{intro}</p>}
        {children}
      </main>
    </div>
  );
}

export default AuthLayout;
