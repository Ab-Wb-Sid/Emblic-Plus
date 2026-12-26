import { useState } from "react";
import { api } from "../api.js";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", code: "", message: "", error: "" });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "loading", code: "", error: "" });
    try {
      const r = await api.post("/newsletter", { email });
      setState({ status: "done", code: r.code || "", message: r.message, error: "" });
    } catch (err) {
      setState({ status: "idle", code: "", error: err.message });
    }
  };

  if (state.status === "done")
    return <p className="news__done" role="status">{state.code ? <>Thanks. Use code <strong>{state.code}</strong> for 5% off your first order.</> : state.message}</p>;

  return (
    <form className="news" onSubmit={submit}>
      <input type="email" required placeholder="Your email address" aria-label="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn btn--lime" disabled={state.status === "loading"}>{state.status === "loading" ? "Sending…" : "Subscribe"}</button>
      {state.error && <p className="news__error" role="alert">{state.error}</p>}
    </form>
  );
}
