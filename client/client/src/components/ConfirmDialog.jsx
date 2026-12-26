import { useEffect, useRef } from "react";

// Render it only while it should be open.
function ConfirmDialog({ title, children, confirmLabel, isBusy, onConfirm, onCancel }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        // Escape key: let React decide, so it can't close during a request.
        e.preventDefault();
        if (!isBusy) onCancel();
      }}
    >
      <h2 id="dialog-title">{title}</h2>
      {children}
      <div className="button-row">
        <button type="button" className="button danger" onClick={onConfirm} disabled={isBusy}>
          {confirmLabel}
        </button>
        <button type="button" className="button secondary" onClick={onCancel} disabled={isBusy}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}

export default ConfirmDialog;
