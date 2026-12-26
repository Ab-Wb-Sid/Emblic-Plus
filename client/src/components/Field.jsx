import { Children, cloneElement } from "react";

/** Label + input + inline error, using the .field / .invalid styles. */
export default function Field({ label, optional, error, full, children }) {
  return (
    <label className={`field${full ? " field--full" : ""}${error ? " invalid" : ""}`}>
      <span>{label} {optional && <small>(optional)</small>}</span>
      {cloneElement(Children.only(children), { "aria-invalid": error ? true : undefined })}
      <em>{error}</em>
    </label>
  );
}
