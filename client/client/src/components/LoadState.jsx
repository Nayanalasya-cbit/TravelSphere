// What to show while shared data is loading or when it failed.
function LoadState({ state, loadingText }) {
  if (state.isLoading) return <p className="hint" role="status">{loadingText}</p>;
  if (!state.error) return null;

  return (
    <div className="message error" role="alert">
      <p>{state.error}</p>
      <button type="button" className="button" onClick={state.retry}>Try again</button>
    </div>
  );
}

export default LoadState;
