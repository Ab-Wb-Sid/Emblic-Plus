import { useEffect, useState } from "react";

/** Pill with a marker that fills up as the order moves along, so state never relies on colour alone. `label` overrides the text. */
export const Status = ({ s, label }) => <span className={`status status--${s}`}><i aria-hidden="true" />{label || s}</span>;

export function PageHead({ title, children }) {
  return <div className="pagehead"><h1>{title}</h1><div className="pagehead__actions">{children}</div></div>;
}

export function Card({ title, children, className = "" }) {
  return <section className={`card ${className}`}>{title && <h2>{title}</h2>}{children}</section>;
}

/** tiny data-loading hook: { data, error, loading, reload } */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    fn().then((data) => live && setState({ data, error: "", loading: false })).catch((e) => live && setState({ data: null, error: e.message, loading: false }));
    return () => { live = false; };
  }, [...deps, tick]); // eslint-disable-line
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export const Err = ({ children }) => (children ? <p className="err">{children}</p> : null);

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

export const Icon = ({ d }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
