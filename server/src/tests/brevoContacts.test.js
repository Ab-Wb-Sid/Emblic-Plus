import test from "node:test";
import assert from "node:assert/strict";
import { env } from "../config/env.js";
import { addToNewsletterList } from "../services/brevoContacts.js";

test("Brevo sync: skipped without settings, sends the right request, never throws", async (t) => {
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; env.brevo.apiKey = ""; env.brevo.listId = 0; });
  t.mock.method(console, "error", () => {});
  const calls = [];
  globalThis.fetch = async (url, o) => { calls.push({ url, o }); return new Response(null, { status: 204 }); };

  env.brevo.apiKey = "";
  assert.equal(await addToNewsletterList("a@b.pk"), false);
  assert.equal(calls.length, 0);

  env.brevo.apiKey = "k";
  env.brevo.listId = 7;
  assert.equal(await addToNewsletterList("a@b.pk"), true);
  assert.equal(calls[0].url, "https://api.brevo.com/v3/contacts");
  assert.equal(calls[0].o.headers["api-key"], "k");
  assert.deepEqual(JSON.parse(calls[0].o.body), { email: "a@b.pk", listIds: [7], updateEnabled: true });

  globalThis.fetch = async () => new Response("bad key", { status: 401 });
  assert.equal(await addToNewsletterList("a@b.pk"), false);
  globalThis.fetch = async () => { throw new Error("offline"); };
  assert.equal(await addToNewsletterList("a@b.pk"), false);
});
