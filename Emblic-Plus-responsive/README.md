# Emblic Plus — MERN store + admin dashboard

```
emblic-plus/
  server/   Express + MongoDB REST API        → http://localhost:5000
  client/   React (Vite) storefront           → http://localhost:5173
  admin/    React (Vite) admin dashboard      → http://localhost:5174
```

## 1. Run it locally

You need **Node 18+** and a MongoDB: either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (copy its connection string) or a local MongoDB.

```bash
npm run install:all                 # installs root + server + client + admin
cp server/.env.example server/.env  # then edit server/.env (see below)
npm run seed                        # loads your 4 products, 2 coupons, settings and the first admin
npm run dev                         # starts API + shop + admin together
```

Edit `server/.env`:

| Variable | What to put |
|---|---|
| `MONGODB_URI` | Your Atlas/local connection string |
| `JWT_SECRET`, `JWT_ADMIN_SECRET` | Two different long random strings (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin login created by `npm run seed` |
| `CLIENT_URLS` | Allowed front-end origins (default is fine locally) |
| `CLOUDINARY_*` | Optional. Without them, uploaded product images are saved to `server/uploads/` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional. Outgoing mail for order emails (confirmation, shipped). Without them, emails are skipped and orders work as before. Brevo's free SMTP relay works well. |
| `SHOP_URL` | Your storefront address, used for the "Track your order" link in emails and the sitemap (default `http://localhost:5173`) |

Then open the shop at `localhost:5173` and the dashboard at `localhost:5174` (sign in with the admin email/password from `.env`). Set a strong `ADMIN_PASSWORD` **before** the first `npm run seed`: the seed never overwrites an existing admin. Change the password later under **Settings** in the dashboard.

`npm run seed` is safe to re-run: it only inserts what's missing and never overwrites your edits. `npm run seed --prefix server -- --fresh` wipes products, coupons and orders first.

## 2. What's in it

**Storefront:** home, shop (filter/sort/search), product page with gallery + reviews, cart drawer, cart page, checkout (COD or bank/JazzCash/Easypaisa), order confirmation, guest order tracking, accounts (register, login, saved address, order history), WhatsApp chat button, an "Order on WhatsApp" button on the cart page that sends the cart as a pre-filled message, loading skeletons, per-page titles and descriptions, a sitemap, `noindex` on private pages, product structured data, order emails (confirmation and shipped) when the customer gave an email address.

**Admin dashboard:** overview (revenue today / 7 / 30 days, 14-day chart, pending orders, top products, low-stock alerts), orders (search, filters, status flow, notes, payment toggle, printable invoice), products (add/edit/hide/delete, multi-image upload, stock, badge), coupons (percent/fixed, minimum spend, expiry, usage limit), review moderation, customers, settings (shipping rules, bank details, WhatsApp number), newsletter CSV export.

## 3. The rules the backend enforces

- **The browser never sets a price.** It sends product slugs and quantities; the server looks up prices, applies the coupon and the shipping rule, and computes the total (`server/src/utils/pricing.js` is the only place money is calculated; the cart preview and the real order use the same function).
- **Prices are frozen into each order line**, so editing a price later never changes old orders.
- **Stock is reserved with conditional atomic updates** at order time and restored if the order fails or is cancelled.
- **Admin routes check a separate admin cookie and re-read the user's role from the database on every request.** A customer session can never open `/api/admin/*`.
- Passwords are bcrypt-hashed; sessions are httpOnly JWT cookies; input is validated with Zod; NoSQL operators are stripped; helmet, CORS allow-list and rate limits are on.
- Reviews need a **delivered** order for that product and are moderated before they count towards the rating.

## 4. API cheat-sheet

Public: `GET /api/products?category=&sort=&q=` · `GET /api/products/:slug` · `POST /api/cart/quote` · `POST /api/orders` · `GET /api/orders/track?orderNumber=&phone=` · `POST /api/auth/register|login|logout|password` · `GET /api/auth/me` · `GET /api/orders/mine` · `GET|POST /api/products/:slug/reviews` · `POST /api/newsletter` · `GET /api/settings` · `GET /api/health`

Admin (cookie from `POST /api/admin/auth/login`): `/api/admin/stats` · `/products` (CRUD) · `/upload` · `/orders` (+ `PATCH /:id`) · `/coupons` (CRUD) · `/reviews` · `/customers` · `/settings` · `/subscribers/export`

## 5. Tests

```bash
npm test --prefix server                                  # pricing rules (no database needed)
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/emblic-test npm test --prefix server   # + full API suite
```

The API suite **wipes the database in `TEST_MONGODB_URI`** — use a throw-away database, never your real one. It covers catalog, quotes, order creation, tampered prices, stock limits and rollback, coupon limits, tracking, auth, admin protection, status changes (cancel restores stock), product/coupon CRUD, settings and reviews. One test ("two simultaneous orders for the last item") checks the stock-reservation race; run it against real MongoDB/Atlas as part of the Testing phase.

## 6. Going to production (preview — covered in the Deployment phase)

- Set `NODE_ENV=production`, strong JWT secrets, `CLIENT_URLS` = your real front-end URLs.
- Build the front ends with `VITE_API_URL=https://your-api-url` (see each `.env.example`).
- Cookies across two different domains need `SameSite=None; Secure` (already the production default), but some browsers block third-party cookies. The most reliable setup is to put the API behind the same domain as the shop (a rewrite/proxy rule). The Deployment plan will cover this.
- Use Cloudinary for images: free hosts wipe local disk on redeploy.
