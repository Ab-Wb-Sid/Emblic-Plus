# 0003. Reserve stock with atomic conditional updates

- **Status:** Accepted
- **Date:** 2026-12-10

## Context
Two customers can order the last bottle at the same moment. Reading the stock, checking it and then saving would allow both orders through.

## Decision
Decrement stock in a single MongoDB update that only matches when `stock >= qty`. Coupon usage is reserved the same way. If any later step fails, reserved stock and coupon usage are rolled back.

## Alternatives considered
- **Multi-document transactions:** stronger guarantees but need a replica set and more setup than this project requires.
- **Check-then-save:** simple but allows overselling.

## Consequences
- No overselling under concurrent orders.
- Rollback is application code, so a crash between steps could leave stock reserved without an order. Worth revisiting if order volume grows.
