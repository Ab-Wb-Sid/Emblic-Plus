/** Label + input + inline error, using the existing .field / .invalid styles. */
export default function Field({ label, optional, error, full, children }) {
  return (
    <label className={`field${full ? " field--full" : ""}${error ? " invalid" : ""}`}>
      <span>{label} {optional && <small>(optional)</small>}</span>
      {children}
      <em>{error}</em>
    </label>
  );
}
