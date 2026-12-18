# 0002. Calculate all prices and totals on the server

- **Status:** Accepted
- **Date:** 2026-12-10

## Context
Anything sent from a browser can be edited. If the client sent prices or totals, a customer could order at a price they chose.

## Decision
The browser sends only product slugs, quantities and an optional coupon code. `services/quote.js` loads prices from MongoDB and `utils/pricing.js` computes subtotal, discount, shipping and total. The same code serves `POST /api/cart/quote` and `POST /api/orders`.

## Alternatives considered
- **Trust client totals and verify afterwards:** easy to forget a check, and the rules would exist in two places.

## Consequences
- Displayed totals always match what is charged.
- Pricing rules live in one file and are covered by unit tests.
- Every cart change needs an API call, which is a small extra request.
