/** Payment screenshots in Cloudinary, against a small local stand-in for its API. */
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

let fake, images;
const calls = [];

before(async () => {
  fake = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c)).on("end", () => {
      const body = Buffer.concat(chunks).toString("latin1");
      const field = (n) => body.match(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`))?.[1] ?? new URLSearchParams(body).get(n);
      const call = { path: req.url, type: field("type"), folder: field("folder"), id: field("public_id"), signature: field("signature") };
      calls.push(call);
      const reply = (code, data) => res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(data));
      if (call.id?.includes("BROKEN")) return reply(500, { error: { message: "down" } });
      reply(200, req.url.endsWith("/destroy") ? { result: "ok" } : { public_id: `${call.folder}/${call.id}`, format: "png" });
    });
  });
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  // the client reads its API address once, when it is first loaded
  process.env.CLOUDINARY_URL = `cloudinary://key:secret@shop?upload_prefix=http://127.0.0.1:${fake.address().port}`;
  Object.assign(process.env, { NODE_ENV: "test", CLOUDINARY_CLOUD_NAME: "shop", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "secret" });
  images = await import("../services/privateImages.js");
});
after(() => { fake.closeAllConnections(); fake.close(); });

test("a payment screenshot is stored as private, opened by an expiring link and removed", async () => {
  const saved = await images.savePrivateImage(Buffer.from("image"), { name: "EP-000001", format: "png" });
  assert.equal(calls[0].path, "/v1_1/shop/image/upload");
  assert.equal(calls[0].type, "authenticated");
  assert.ok(calls[0].signature);
  assert.match(saved.key, /^payment-screenshots\/EP-000001-[0-9a-f]{12}$/);

  const { url } = await images.openPrivateImage(saved);
  const q = new URL(url).searchParams;
  assert.equal(q.get("type"), "authenticated");
  assert.equal(q.get("public_id"), saved.key);
  assert.ok(q.get("signature"));
  assert.ok(!url.includes("secret"));
  const left = Number(q.get("expires_at")) - Date.now() / 1000;
  assert.ok(left > 200 && left <= 300, `expires in ${left}s`);

  await images.deletePrivateImage(saved);
  assert.equal(calls.at(-1).path, "/v1_1/shop/image/destroy");
  assert.equal(calls.at(-1).type, "authenticated");
  assert.equal(calls.at(-1).id, saved.key);
});

test("a Cloudinary failure becomes a clear message", async () => {
  await assert.rejects(images.savePrivateImage(Buffer.from("image"), { name: "BROKEN", format: "png" }), { status: 502, message: /Couldn't save the screenshot/ });
  await assert.rejects(images.deletePrivateImage({ key: "payment-screenshots/BROKEN" }), { status: 502 });
});
