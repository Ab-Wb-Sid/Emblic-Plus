import { env } from "../config/env.js";

/**
 * Adds a subscriber to the Brevo newsletter list. Never throws.
 * Does nothing (and returns false) when BREVO_API_KEY / BREVO_LIST_ID are not set.
 * emailBlacklisted is deliberately not sent, so someone who unsubscribed in Brevo stays unsubscribed.
 */
export async function addToNewsletterList(email) {
  const { apiKey, listId } = env.brevo;
  if (!apiKey || !listId) return false;
  try {
    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, listIds: [listId], updateEnabled: true }),
      signal: AbortSignal.timeout(10_000)
    });
    if (res.ok) return true;
    console.error(`[brevo] could not add a subscriber: ${res.status} ${(await res.text()).slice(0, 200)}`);
  } catch (err) {
    console.error(`[brevo] could not add a subscriber: ${err.message}`);
  }
  return false;
}
