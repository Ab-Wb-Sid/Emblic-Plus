# 0007. A WhatsApp order is a chat message, not an order record

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
Many buyers in Pakistan prefer to order by chat. The cart page now has an "Order on WhatsApp" button that opens the shop's WhatsApp number with the cart written into the message.

## Decision
The button only opens a chat. It sends nothing to our server, so it creates no order, reserves no stock and uses no coupon. The prices in the message come from the server quote (decision 0002), never from the browser's own arithmetic. The button is hidden when no WhatsApp number is set in Settings.

## Alternatives considered
- **Create a pending order first, then open WhatsApp with its order number:** gives one record per order, but needs a new endpoint and a decision on stock for unconfirmed orders. Possible later.
- **Skip the feature:** buyers who dislike forms would leave.

## Consequences
- Orders agreed over WhatsApp do not appear in the dashboard, and stock is not reduced.
- The shopper can edit the message before sending, so the seller must confirm the final price and availability in the chat.
