import nodemailer from "nodemailer";
import { env } from "../config/env.js";

/**
 * The only place that talks to an SMTP server.
 *
 * Rules:
 *  - sendMail() NEVER throws. A mail problem must not break an order or a status change.
 *  - With no SMTP settings, mail is skipped (one log line in development, silent in tests).
 *  - Tests can swap the transport with setTransport() and read what would have been sent.
 */
let transport = null;
let override = null;

function getTransport() {
  if (override) return override;
  if (!env.hasMail) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465, // 465 = implicit TLS; 587 and 2525 = STARTTLS
      requireTLS: env.isProd, // never send the SMTP password over an unencrypted connection
      auth: { user: env.mail.user, pass: env.mail.pass },
      connectionTimeout: 10_000,
      socketTimeout: 15_000
    });
  }
  return transport;
}

/** Test hook: pass an object with sendMail(msg), or null to restore the real transport. */
export function setTransport(t) {
  override = t;
}

/** @returns {Promise<boolean>} true if the message was handed to the SMTP server */
export async function sendMail({ to, subject, text, html }) {
  if (!to) return false;
  const t = getTransport();
  if (!t) {
    if (process.env.NODE_ENV === "development") console.log(`[mail] skipped (SMTP not configured): "${subject}" -> ${to}`);
    return false;
  }
  try {
    await t.sendMail({ from: env.mail.from, to, subject, text, html });
    return true;
  } catch (err) {
    console.error(`[mail] failed: "${subject}" -> ${to}: ${err.message}`);
    return false;
  }
}
