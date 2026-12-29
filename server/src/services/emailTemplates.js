/**
 * Plain functions that turn an order into { subject, text, html }.
 * No database, no network: easy to unit test.
 * Everything that comes from a customer is HTML-escaped before it reaches the HTML body.
 */
export const esc = (v = "") =>
  String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const pkr = (n = 0) => `PKR ${Number(n).toLocaleString("en-US")}`;

const BRAND = "#1f4d3a";

function layout(title, bodyHtml, footer = "You are receiving this because you placed an order at Emblic Plus.") {
  return `<!doctype html><html><body style="margin:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:8px;overflow:hidden">
<tr><td style="background:${BRAND};color:#fff;padding:18px 24px;font-size:20px;font-weight:bold">Emblic Plus</td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 12px;font-size:20px">${esc(title)}</h1>${bodyHtml}</td></tr>
<tr><td style="padding:16px 24px;background:#faf8f4;color:#777;font-size:12px">${esc(footer)}</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(order) {
  const rows = order.items
    .map(
      (i) => `<tr><td style="padding:6px 0">${esc(i.name)}${i.size ? ` <span style="color:#777">(${esc(i.size)})</span>` : ""} × ${i.qty}</td>
<td align="right" style="padding:6px 0">${pkr(i.price * i.qty)}</td></tr>`
    )
    .join("");
  const line = (label, value, bold) =>
    `<tr><td style="padding:4px 0;${bold ? "font-weight:bold;border-top:1px solid #eee" : "color:#555"}">${label}</td><td align="right" style="padding:4px 0;${bold ? "font-weight:bold;border-top:1px solid #eee" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}
${line("Subtotal", pkr(order.subtotal))}
${order.discount ? line(`Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}`, `− ${pkr(order.discount)}`) : ""}
${line("Delivery", order.shippingFee ? pkr(order.shippingFee) : "Free")}
${line("Total", pkr(order.total), true)}</table>`;
}

function itemsText(order) {
  const lines = order.items.map((i) => `- ${i.name}${i.size ? ` (${i.size})` : ""} x ${i.qty}: ${pkr(i.price * i.qty)}`);
  lines.push(`Subtotal: ${pkr(order.subtotal)}`);
  if (order.discount) lines.push(`Discount${order.couponCode ? ` (${order.couponCode})` : ""}: -${pkr(order.discount)}`);
  lines.push(`Delivery: ${order.shippingFee ? pkr(order.shippingFee) : "Free"}`);
  lines.push(`Total: ${pkr(order.total)}`);
  return lines.join("\n");
}

const addressLine = (o) => [o.shipping?.address, o.shipping?.city, o.shipping?.postal].filter(Boolean).join(", ");
const paymentLabel = (o) => (o.paymentMethod === "bank" ? "Bank / JazzCash / Easypaisa transfer" : "Cash on delivery");

function bankBlock(bank) {
  if (!bank) return { html: "", text: "" };
  const rows = [
    ["Bank", bank.bankName],
    ["Account title", bank.accountTitle],
    ["Account number", bank.accountNumber],
    ["IBAN", bank.iban],
    ["JazzCash", bank.jazzcash],
    ["Easypaisa", bank.easypaisa]
  ].filter(([, v]) => v);
  if (!rows.length) return { html: "", text: "" };
  return {
    html: `<p style="margin:16px 0 4px"><strong>Where to send your payment</strong></p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px">${rows
      .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#555">${esc(k)}</td><td>${esc(v)}</td></tr>`)
      .join("")}</table>
<p style="font-size:13px;color:#555">Please quote your order number when you pay. We confirm your order once the payment arrives.</p>`,
    text: `\nWhere to send your payment:\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\nPlease quote your order number when you pay. We confirm your order once the payment arrives.\n`
  };
}

/** @param order a plain order object (DTO or Mongoose doc fields)  @param opts {bank, trackUrl} */
export function orderConfirmation(order, { bank = null, trackUrl = "" } = {}) {
  const name = order.customer?.firstName || "there";
  const b = bankBlock(order.paymentMethod === "bank" ? bank : null);
  const subject = `Order ${order.orderNumber} received: thank you, ${name}`;

  const html = layout(
    `Thank you, ${name}! We've received your order`,
    `<p style="margin:0 0 16px">Your order number is <strong>${esc(order.orderNumber)}</strong>.</p>
${itemsTable(order)}
<p style="margin:16px 0 4px"><strong>Delivering to</strong></p>
<p style="margin:0;font-size:14px">${esc(order.customer.firstName)} ${esc(order.customer.lastName)}<br>${esc(addressLine(order))}<br>${esc(order.customer.phone)}</p>
<p style="margin:16px 0 4px"><strong>Payment</strong></p>
<p style="margin:0;font-size:14px">${esc(paymentLabel(order))}</p>
${b.html}
${trackUrl ? `<p style="margin:20px 0 0"><a href="${esc(trackUrl)}" style="background:${BRAND};color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">Track your order</a></p>` : ""}`
  );

  const text = `Thank you, ${name}! We've received your order ${order.orderNumber}.

${itemsText(order)}

Delivering to: ${order.customer.firstName} ${order.customer.lastName}, ${addressLine(order)}, ${order.customer.phone}
Payment: ${paymentLabel(order)}
${b.text}${trackUrl ? `\nTrack your order: ${trackUrl}\n` : ""}
Emblic Plus`;

  return { subject, text, html };
}

export function orderShipped(order, { trackUrl = "" } = {}) {
  const name = order.customer?.firstName || "there";
  const subject = `Your order ${order.orderNumber} is on its way`;
  const cod = order.paymentMethod === "cod" && order.paymentStatus !== "paid";

  const html = layout(
    `Good news, ${name}! Your order has shipped`,
    `<p style="margin:0 0 12px">Order <strong>${esc(order.orderNumber)}</strong> is on its way to ${esc(addressLine(order))}.</p>
${cod ? `<p style="margin:0 0 12px;font-size:14px">Please keep <strong>${pkr(order.total)}</strong> ready for the rider (cash on delivery).</p>` : ""}
${itemsTable(order)}
${trackUrl ? `<p style="margin:20px 0 0"><a href="${esc(trackUrl)}" style="background:${BRAND};color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">Track your order</a></p>` : ""}`
  );

  const text = `Good news, ${name}! Order ${order.orderNumber} is on its way to ${addressLine(order)}.
${cod ? `\nPlease keep ${pkr(order.total)} ready for the rider (cash on delivery).\n` : ""}
${itemsText(order)}
${trackUrl ? `\nTrack your order: ${trackUrl}\n` : ""}
Emblic Plus`;

  return { subject, text, html };
}

/** `reason` is what the admin wrote; the customer sees the same words on the order page. */
export function paymentRejected(order, { trackUrl = "" } = {}) {
  const name = order.customer?.firstName || "there";
  const canUpload = order.proof.left > 0;
  const next = canUpload
    ? "Your order is still saved. Please check your payment, then open your order and upload a new screenshot."
    : "Your order is still saved. Please contact us so we can sort out the payment.";
  const html = layout(
    "We couldn't approve your payment screenshot",
    `<p style="margin:0 0 12px">Hi ${esc(name)}, we checked the payment screenshot for order <strong>${esc(order.orderNumber)}</strong> (${pkr(order.total)}) and couldn't approve it.</p>
<p style="margin:0 0 16px;padding:12px 16px;background:#f6f3ee;border-left:4px solid ${BRAND}"><strong>Reason:</strong> ${esc(order.proof.reason)}</p>
<p style="margin:0">${next}</p>
${trackUrl ? `<p style="margin:20px 0 0"><a href="${esc(trackUrl)}" style="background:${BRAND};color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">${canUpload ? "Upload a new screenshot" : "See your order"}</a></p>` : ""}`
  );
  const text = `Hi ${name}, we checked the payment screenshot for order ${order.orderNumber} (${pkr(order.total)}) and couldn't approve it.

Reason: ${order.proof.reason}

${next}
${trackUrl ? `\nOpen your order: ${trackUrl}\n` : ""}
Emblic Plus`;
  return { subject: `Payment for order ${order.orderNumber} not approved`, text, html };
}

export function welcomeCode({ code, shopUrl }) {
  const footer = "You are receiving this because this address was entered in the newsletter box at Emblic Plus. If that wasn't you, ignore this email.";
  const html = layout(
    "Welcome to the Emblic circle",
    `<p style="margin:0 0 12px">Use this code at checkout for a discount on your first order:</p>
<p style="margin:0 0 16px;font-size:24px;font-weight:bold;letter-spacing:2px">${esc(code)}</p>
<p style="margin:0"><a href="${esc(shopUrl)}/shop" style="background:${BRAND};color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">Shop now</a></p>`,
    footer
  );
  const text = `Welcome to the Emblic circle.\n\nUse code ${code} at checkout for a discount on your first order.\nShop: ${shopUrl}/shop\n\n${footer}\n\nEmblic Plus`;
  return { subject: "Your Emblic Plus discount code", text, html };
}

export function passwordReset({ resetUrl }) {
  const footer = "You are receiving this because a password reset was requested for this address at Emblic Plus. If that wasn't you, ignore this email: your password is unchanged.";
  const html = layout(
    "Reset your password",
    `<p style="margin:0 0 16px">Use the button below to choose a new password. The link works once, for 30 minutes.</p>
<p style="margin:0"><a href="${esc(resetUrl)}" style="background:${BRAND};color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">Choose a new password</a></p>`,
    footer
  );
  const text = `Reset your Emblic Plus password\n\nOpen this link to choose a new password (works once, for 30 minutes):\n${resetUrl}\n\n${footer}`;
  return { subject: "Reset your Emblic Plus password", text, html };
}
