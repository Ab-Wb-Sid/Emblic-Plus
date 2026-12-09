import { useEffect } from "react";
import { API_BASE } from "./api.js";

export const money = (n) => `PKR ${Math.round(n || 0).toLocaleString("en-PK")}`;

/** Seeded images live in /public/images; admin uploads are served by the API. */
export const imgSrc = (src) => (src && src.startsWith("/uploads") ? API_BASE + src : src);

export const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Hyderabad", "Other"];
export const PHONE_RX = /^(\+92|0)3[0-9]{2}-?[0-9]{7}$/;

export const fmtDate = (d) => new Date(d).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

export function useSeo(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | Emblic Plus` : "Emblic Plus | Pure Amla Hair Oil";
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
