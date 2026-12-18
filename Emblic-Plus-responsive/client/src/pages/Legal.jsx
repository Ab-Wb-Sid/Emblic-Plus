import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { POLICY, LEGAL_LINKS, getLegal } from "../data/legal.js";
import { useShop } from "../context/ShopContext.jsx";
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
    return url.startsWith("/") ? <Link key={i} to={url}>{label}</Link> : <a key={i} href={url} target="_blank" rel="noopener noreferrer">{label}</a>;
  });
}

function Block({ b }) {
  if (b.p) return <p><Inline text={b.p} /></p>;
  if (b.ul) return <ul>{b.ul.map((t) => <li key={t}><Inline text={t} /></li>)}</ul>;
  if (b.note) return <p className="legal__note"><i className="fa-solid fa-circle-info" /> <span><Inline text={b.note} /></span></p>;
  return null;
}

function ContactBox({ settings }) {
  const email = settings.contactEmail;
  const wa = settings.whatsapp;
  return (
    <section className="legal__contact" id="contact">
      <h2>Contact us</h2>
      <p>Questions about this page, your order or your personal information? We are happy to help.</p>
      <div className="legal__contact-row">
        {wa && <a className="btn btn-sm" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp" /> WhatsApp</a>}
        {email && <a className="btn btn-sm btn-outline" href={`mailto:${email}`}><i className="fa-solid fa-envelope" /> {email}</a>}
        {!wa && !email && <p className="muted small">Please use the contact options on our website, or the chat button, to reach us.</p>}
      </div>
      {POLICY.address && <p className="muted small"><i className="fa-solid fa-location-dot" /> {POLICY.address}</p>}
    </section>
  );
}

export default function Legal({ doc }) {
  const { settings } = useShop();
  const data = getLegal(doc, { money, settings });
  useSeo(data ? data.title : "Not found", data?.subtitle);
  const [active, setActive] = useState(null);
  const [wide] = useState(() => typeof window === "undefined" || window.innerWidth > 860); // contents list starts closed on phones

  // highlight the section being read
  useEffect(() => {
    if (!data) return;
    const els = data.sections.map((s) => document.getElementById(s.id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-90px 0px -65% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [doc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <NotFound />;
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <section className="legal-hero">
        <div className="container">
          <span className="legal-hero__icon"><i className={`fa-solid ${data.icon}`} /></span>
          <h1>{data.title}</h1>
          <p>{data.subtitle}</p>
          <p className="legal-hero__date">Last updated: {POLICY.updated}</p>
        </div>
      </section>

      <section className="legal">
        <div className="container legal__grid">
          <nav aria-label="On this page">
           <details className="legal__toc" open={wide}>
            <summary>On this page</summary>
            <ol>
              {data.sections.map((s) => (
                <li key={s.id}><button className={active === s.id ? "active" : ""} onClick={() => go(s.id)}>{s.title}</button></li>
              ))}
              <li><button className={active === "contact" ? "active" : ""} onClick={() => go("contact")}>Contact us</button></li>
            </ol>
           </details>
          </nav>

          <article className="legal__body">
            <p className="legal__intro"><Inline text={data.intro} /></p>

            {data.glance && (
              <div className="legal__glance">
                {data.glance.map((g) => (
                  <div key={g.title}><i className={`fa-solid ${g.icon}`} /><strong>{g.title}</strong><span>{g.text}</span></div>
                ))}
              </div>
            )}

            {data.sections.map((s, i) => (
              <section key={s.id} id={s.id} className="legal__section">
                <h2><span>{i + 1}</span> {s.title}</h2>
                {s.blocks.map((b, j) => <Block key={j} b={b} />)}
              </section>
            ))}

            <ContactBox settings={settings} />

            <div className="legal__more">
              <h4>Related policies</h4>
              <div>{LEGAL_LINKS.filter(([to]) => to !== `/${doc}`).map(([to, label]) => <Link key={to} to={to}>{label} <i className="fa-solid fa-arrow-right" /></Link>)}</div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
