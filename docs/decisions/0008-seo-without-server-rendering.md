# 0008. Search engine basics without server-side rendering

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
The storefront is a React single-page app on a static host, with the API on a different address. Page tags are set in the browser, and the product list lives in the database.

## Decision
- The API serves `/api/sitemap.xml`, built from active products and `SHOP_URL`. After deployment, `robots.txt` points to it.
- `useSeo` sets title, description and canonical link per page, and `noindex` on private pages. Product pages add schema.org data.
- Pages are not rendered on the server.

## Alternatives considered
- **Server-side rendering (for example Next.js):** gives every crawler finished HTML, but means rewriting the storefront.
- **Pre-rendering at build time:** product pages change from the admin, so it would go stale.

## Consequences
- Google runs JavaScript, so titles, canonical links and product data are read. Link previews in WhatsApp and Facebook do not run JavaScript, so they show the shop-wide preview from `index.html` for every page.
- The sitemap is only as correct as `SHOP_URL`. Set it before deployment.
