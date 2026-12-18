# 0004. Keep sessions in httpOnly cookies, not localStorage

- **Status:** Accepted
- **Date:** 2026-12-10

## Context
The login token must be stored somewhere in the browser. Tokens in `localStorage` can be stolen by any injected script.

## Decision
Issue a JWT in an `httpOnly` cookie. Shop and admin use different cookie names and secrets. In development Vite proxies `/api`, so the browser sees one origin.

## Alternatives considered
- **Token in localStorage, sent as a header:** simpler across domains, but exposed to cross-site scripting.

## Consequences
- JavaScript cannot read the token.
- Cross-domain production setups need `SameSite=None; Secure`, and some browsers restrict third-party cookies. Serving the API under the shop's domain avoids this.
