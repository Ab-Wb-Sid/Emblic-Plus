# 0001. Separate admin dashboard from the storefront

- **Status:** Accepted
- **Date:** 2026-12-10

## Context
The shop is used by customers and the dashboard only by staff. Both need the same data from one backend.

## Decision
Build two React apps (`client/` and `admin/`) that call one Express API. Admin routes live under `/api/admin/*`, use their own login, cookie (`ep_admin`) and signing secret (`JWT_ADMIN_SECRET`).

## Alternatives considered
- **One React app with admin pages inside it:** simpler to run, but customers would download admin code and a mistake in route guarding could expose admin screens.
- **Server-rendered admin pages:** would mix a second approach into a React project.

## Consequences
- Smaller public bundle and independent deployment of the admin.
- A customer session can never act as an admin session.
- Two front-end projects to install, build and deploy.
