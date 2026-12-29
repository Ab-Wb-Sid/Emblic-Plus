import { useEffect } from "react";
import { API_BASE } from "./api.js";

export const money = (n) => `PKR ${Math.round(n || 0).toLocaleString("en-PK")}`;

/** Seeded images live in /public/images; admin uploads are served by the API. */
export const imgSrc = (src) => (src && src.startsWith("/uploads") ? API_BASE + src : src);

export const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Hyderabad", "Other"];
export const PHONE_RX = /^(\+92|0)3[0-9]{2}-?[0-9]{7}$/;

export const fmtDate = (d) => new Date(d).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

/** Sets the tab title, description, canonical link and (for private pages) noindex. */
export function useSeo(title, description, { noindex = false } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | Emblic Plus` : "Emblic Plus | 100% Natural Hair Oil";
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);

    const head = document.head;
    const link = head.querySelector('link[rel="canonical"]') || head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }));
    link.href = window.location.origin + window.location.pathname;

    let robots = head.querySelector('meta[name="robots"]');
    if (noindex) {
      robots ||= head.appendChild(Object.assign(document.createElement("meta"), { name: "robots" }));
      robots.content = "noindex, nofollow";
    }
    return () => robots?.remove(); // the next page decides for itself
  }, [title, description, noindex]);
}

/** Adds structured data (schema.org) for search engines while the page is shown. */
export function useJsonLd(data) {
  const json = data ? JSON.stringify(data) : "";
  useEffect(() => {
    if (!json) return;
    const el = Object.assign(document.createElement("script"), { type: "application/ld+json", textContent: json });
    document.head.appendChild(el);
    return () => el.remove();
  }, [json]);
}
