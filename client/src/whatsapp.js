import { money } from "./utils.js";

/**
 * Builds a wa.me link carrying the cart as a pre-filled message.
 * Every number comes from the server quote (decision 0002); nothing is priced here.
 */
export function whatsappOrderUrl(number, quote) {
  const lines = quote.lines.map((l) => `• ${l.qty} × ${l.name} (${l.size}) — ${money(l.lineTotal)}`);
  const text = [
    "Hi Emblic Plus! I'd like to order:",
    "",
    ...lines,
    "",
    `Subtotal: ${money(quote.subtotal)}`,
    ...(quote.discount ? [`Discount (${quote.couponCode}): −${money(quote.discount)}`] : []),
    `Delivery: ${quote.shipping ? money(quote.shipping) : "Free"}`,
    `Total: ${money(quote.total)}`,
    "",
    "My name, delivery address and city:"
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
