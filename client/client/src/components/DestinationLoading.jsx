import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const STAGES = ["Fetching spots...", "Grouping beaches, forts and cafes...", "Estimating daily costs..."];
const SECONDS_PER_STAGE = 7;
const SLOW_AFTER_SECONDS = 25;
const SKELETONS = 6;

// Give it a new key for every attempt, so the timer starts again.
function DestinationLoading({ onRetry }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(seconds / SECONDS_PER_STAGE))];
  const isSlow = seconds >= SLOW_AFTER_SECONDS;

  return (
    <>
      <div className="loading-panel" role="status" aria-live="polite">
        <p>
          <strong>{stage}</strong>{" "}
          {/* Hidden from screen readers, which would read out every second. */}
          <span className="muted" aria-hidden="true">{seconds}s elapsed</span>
        </p>
        <div className="road" aria-hidden="true" />
        <p className="hint">First-time lookups can take up to 30 seconds. After that, it opens at once.</p>
        {isSlow && (
          <div className="message warning">
            <p>This is taking longer than usual.</p>
            <div className="button-row">
              <button type="button" className="button" onClick={onRetry}>Retry</button>
              <Link to="/dashboard" className="button secondary">Back to Home</Link>
            </div>
          </div>
        )}
      </div>

      <ul className="place-grid" aria-hidden="true">
        {Array.from({ length: SKELETONS }, (_, i) => (
          <li key={i} className="place-card skeleton">
            <div className="place-photo" />
            <div className="place-text">
              <span />
              <span />
              <span />
              <span />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default DestinationLoading;
