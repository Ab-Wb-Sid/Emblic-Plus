import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { POLICY, LEGAL_LINKS, getLegal } from "../data/legal.js";
import { useShop } from "../context/ShopContext.jsx";
import { scrollTo, useTitleReveal } from "../lib/motion.js";
import { money, useSeo } from "../utils.js";
import NotFound from "./NotFound.jsx";

/* tiny inline renderer: **bold** and [text](url) */
function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    const [, label, url] = m;
    return url.startsWith("/") ? <Link key={i} to={url} className="link">{label}</Link> : <a key={i} href={url} className="link" target="_blank" rel="noopener noreferrer">{label}</a>;
  });
}

function Block({ b }) {
  if (b.p) return <p><Inline text={b.p} /></p>;
  if (b.ul) return <ul>{b.ul.map((t) => <li key={t}><Inline text={t} /></li>)}</ul>;
  if (b.note) return <p className="legal__note"><Inline text={b.note} /></p>;
  return null;
}

function ContactBox({ settings }) {
  const email = settings.contactEmail;
  const wa = settings.whatsapp;
  return (
    <section className="legal__contact" id="contact" tabIndex={-1}>
      <h2 className="h2">Contact us</h2>
      <p>Questions about this page, your order or your personal information? We are happy to help.</p>
      <div className="legal__contact-row">
        {wa && <a className="btn" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        {email && <a className="btn btn--line" href={`mailto:${email}`}>{email}</a>}
        {!wa && !email && <p className="small">Please use the contact options on our website, or the chat button, to reach us.</p>}
      </div>
      {POLICY.address && <p className="small">{POLICY.address}</p>}
    </section>
  );
}

export default function Legal({ doc }) {
  const { settings } = useShop();
  const data = getLegal(doc, { money, settings });
  useSeo(data ? data.title : "Not found", data?.subtitle);
  const [active, setActive] = useState(null);
  const [wide] = useState(() => typeof window === "undefined" || window.innerWidth > 960); // contents list starts closed on phones

  const title = useRef(null);
  useTitleReveal(title, [doc]);

  // highlight the section being read
  useEffect(() => {
    if (!data) return;
    const els = [...data.sections.map((s) => s.id), "contact"].map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-90px 0px -65% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [doc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <NotFound />;
  const go = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    scrollTo(el, { offset: id === "contact" ? -100 : -60 });
    el.focus({ preventScroll: true });
  };

  return (
    <div className="legal">
      <header className="masthead">
        <h1 className="display" ref={title}>{data.title}</h1>
        <div>
          <p className="lead">{data.subtitle}</p>
          <p className="legal__date">Last updated: {POLICY.updated}</p>
        </div>
      </header>

      {data.glance && (
        <ul className="legal__glance">
          {data.glance.map((g) => <li key={g.text}><strong>{g.title}</strong><span>{g.text}</span></li>)}
        </ul>
      )}

      <div className="legal__grid">
        <nav className="legal__nav" aria-label="On this page" data-lenis-prevent={wide || undefined}>
          <details className="legal__toc" open={wide}>
            <summary>On this page</summary>
            <ol>
              {[...data.sections, { id: "contact", title: "Contact us" }].map((s) => (
                <li key={s.id}><button className={active === s.id ? "is-active" : ""} aria-current={active === s.id ? "true" : undefined} onClick={() => go(s.id)}>{s.title}</button></li>
              ))}
            </ol>
          </details>
        </nav>

        <article className="legal__body">
          <p className="lead legal__intro"><Inline text={data.intro} /></p>
          {data.sections.map((s, i) => (
            <section key={s.id} id={s.id} className="legal__section" tabIndex={-1}>
              <span className="legal__num" aria-hidden="true">{i + 1}</span>
              <div>
                <h2>{s.title}</h2>
                {s.blocks.map((b, j) => <Block key={j} b={b} />)}
              </div>
            </section>
          ))}
          <ContactBox settings={settings} />
          <nav className="legal__more" aria-label="Related policies">
            <h2>Related policies</h2>
            {LEGAL_LINKS.filter(([to]) => to !== `/${doc}`).map(([to, label]) => <Link key={to} to={to} className="btn btn--line">{label}</Link>)}
          </nav>
        </article>
      </div>
    </div>
  );
}
