# 0009. Host the front ends on Cloudflare Pages and the API on Render, under one domain

- **Status:** Accepted
- **Date:** 2026-12-24

## Context
The system is two static React apps and one Express API with MongoDB. Login cookies must work in every browser, hosting disks must not be trusted with uploads, and the starting budget is free tiers.

## Decision
| Part | Service | Address |
| --- | --- | --- |
| Storefront | Cloudflare Pages | `https://emblicplus.com` (`www` redirects to it) |
| Admin | Cloudflare Pages | `https://admin.emblicplus.com` |
| API | Render web service | `https://api.emblicplus.com` |
| Database | MongoDB Atlas | not public |
| Images | Cloudinary | |
| Email | Brevo SMTP, port 2525 | |

- All three addresses share one registrable domain, so they are **same-site**. Cookies stay `SameSite=Lax; Secure; HttpOnly`; `SameSite=None` is not needed.
- They are still different **origins**, so the API keeps an explicit CORS allow-list and the front ends send `credentials: "include"`.
- Render checks `/api/ready`, which fails when the database does not answer. `/api/health` stays as a liveness report.
- In production the API refuses to start without database, secrets, origins and Cloudinary settings. Missing SMTP only warns, because an order must never depend on email (decision 0005).

## Alternatives considered
- **Default `pages.dev` and `onrender.com` addresses:** cross-site, so login depends on third-party cookies.
- **One server serving API and both apps:** one origin, but the shop would be down whenever the free API is asleep.
- **SMTP on port 587:** blocked on Render's free web services.

## Consequences
- The free API sleeps when idle, so the first request afterwards is slow. Move to a paid instance before real trading.
- Login does not work on Pages preview addresses; they are not in the allow-list.
- Atlas free clusters have no dependable backups, so backups are a manual job until the plan is upgraded.
- Atlas must allow Render's outbound ranges, which are shared with other Render customers. The database password is the real protection.
