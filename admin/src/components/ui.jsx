import { useEffect, useState } from "react";

export const Status = ({ s }) => <span className={`status status--${s}`}>{s}</span>;

export function PageHead({ title, children }) {
  return <div className="pagehead"><h1>{title}</h1><div className="pagehead__actions">{children}</div></div>;
}

export function Card({ title, children, className = "" }) {
  return <section className={`card ${className}`}>{title && <h3>{title}</h3>}{children}</section>;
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
      <button disabled={page <= 1} onClick={() => onPage(page - 1)}>← Prev</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next →</button>
    </div>
  );
}
