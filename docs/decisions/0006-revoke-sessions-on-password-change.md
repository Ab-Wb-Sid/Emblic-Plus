# 0006. End other sessions when a password changes

- **Status:** Accepted
- **Date:** 2026-12-11

## Context
Sessions are JWTs in cookies (decision 0004), which stay valid until they expire. Changing a password would not remove someone who is already signed in.

## Decision
Each user has a `tokenVersion` number that is copied into the token. A password change raises it, and a token with an older number is rejected. The browser making the change is issued a new token.

## Alternatives considered
- **Server-side session store:** full control, but more moving parts than needed.
- **Blocklist of revoked tokens:** needs storage and cleanup.

## Consequences
- No extra database query: the user is already loaded on each authenticated request.
- Revocation is all-or-nothing per account (shop and admin). Logging out still only clears the cookie.
- Existing sessions stay valid after this release (missing version counts as 0).
