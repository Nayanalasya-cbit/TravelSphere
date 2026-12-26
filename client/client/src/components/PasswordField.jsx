import { useState } from "react";

function PasswordField({ label, value, onChange, isNew = false }) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="password-field">
      <label className="field">
        {label}
        <input
          type={isVisible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? 8 : undefined}
          required
        />
        {isNew && <small>At least 8 characters</small>}
      </label>

      <button
        type="button"
        className="text-button"
        onClick={() => setIsVisible((current) => !current)}
      >
        {isVisible ? "Hide password" : "Show password"}
      </button>
    </div>
  );
}

export default PasswordField;
