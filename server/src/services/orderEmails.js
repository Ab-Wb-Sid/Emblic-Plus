import { env } from "../config/env.js";
import { sendMail } from "./mailer.js";
import { orderConfirmation, orderShipped, paymentRejected } from "./emailTemplates.js";

/**
 * Order emails. These functions are safe to call without await:
 * they never throw and they do nothing when the customer left no email address.
 */
// The link carries the order number only. The phone number is never put in a URL (it would end up in logs and history).
const trackUrl = (order) => `${env.shopUrl}/track?orderNumber=${encodeURIComponent(order.orderNumber)}`;

export async function sendOrderPlacedEmail(order, bank = null) {
  try {
    const to = order.customer?.email;
    if (!to) return false;
    return await sendMail({ to, ...orderConfirmation(order, { bank, trackUrl: trackUrl(order) }) });
  } catch (err) {
    console.error(`[mail] could not build confirmation for ${order?.orderNumber}: ${err.message}`);
    return false;
  }
}

export async function sendOrderShippedEmail(order) {
  try {
    const to = order.customer?.email;
    if (!to) return false;
    return await sendMail({ to, ...orderShipped(order, { trackUrl: trackUrl(order) }) });
  } catch (err) {
    console.error(`[mail] could not build shipped email for ${order?.orderNumber}: ${err.message}`);
    return false;
  }
}

/** @returns {Promise<boolean>} true if it was sent, so the admin knows whether the customer still has to be told */
export async function sendPaymentRejectedEmail(order) {
  try {
    const to = order.customer?.email;
    if (!to) return false;
    return await sendMail({ to, ...paymentRejected(order, { trackUrl: trackUrl(order) }) });
  } catch (err) {
    console.error(`[mail] could not build rejection email for ${order?.orderNumber}: ${err.message}`);
    return false;
  }
}
