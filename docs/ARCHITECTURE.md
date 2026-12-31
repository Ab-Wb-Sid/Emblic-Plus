# Emblic Plus: Architecture

> Describes how the system is built and why. For setup and run instructions, see the root [`README.md`](../README.md). For the reasoning behind individual choices, see [`decisions/`](./decisions/).

## 1. Overview

Emblic Plus is an e-commerce system for a hair-oil brand, built on the **MERN stack** (MongoDB, Express, React, Node.js).

It follows a **three-tier client-server architecture** with a decoupled front end:

- **Presentation tier:** two separate React single-page apps, the customer **storefront** (`client/`) and the staff **admin dashboard** (`admin/`).
- **Application tier:** one **Express REST API** (`server/`) that holds all business rules.
- **Data tier:** **MongoDB**, accessed only through the API via Mongoose.

Both front ends talk to the same API over HTTP and JSON. Neither touches the database directly.

## 2. System context

```mermaid
flowchart LR
    Customer([Customer]) --> Shop["client/<br/>React storefront<br/>:5173"]
    Staff([Admin staff]) --> Admin["admin/<br/>React dashboard<br/>:5174"]
    Shop -- "HTTP / JSON<br/>/api/*" --> API
    Admin -- "HTTP / JSON<br/>/api/admin/*" --> API
    API["server/<br/>Express REST API<br/>:5000"] -- Mongoose --> DB[(MongoDB<br/>Atlas)]
    API -. "image uploads<br/>(optional)" .-> Cloud[(Cloudinary)]
    API -. "order emails<br/>(optional)" .-> Mail[(SMTP provider)]
```

| Part | Folder | Technology | Dev port | Audience |
| --- | --- | --- | --- | --- |
| Storefront | `client/` | React, Vite, React Router | 5173 | Customers |
| Admin dashboard | `admin/` | React, Vite, React Router | 5174 | Staff only |
| REST API | `server/` | Node.js, Express, Mongoose, Zod | 5000 | Both front ends |
| Database | MongoDB Atlas or local | MongoDB | 27017 | API only |

### Why the admin app is separate from the storefront
- **Different users and trust levels.** Customers never need dashboard code, and staff sessions are kept apart from customer sessions (see section 6).
- **Smaller public bundle.** The shop does not ship charts, tables or admin screens.
- **Independent deployment.** The admin can live on a private URL and change without touching the shop.

## 3. Server architecture: layered MVC

The server is a **monolith** (one deployable API) organised in layers. It is MVC where the **View is the React front ends**, which is why there is no `views/` folder. The server returns JSON, not HTML.

```mermaid
flowchart TD
    Req[HTTP request] --> MW1["app.js<br/>helmet, CORS allow-list, JSON limit,<br/>cookie parser, mongo-sanitize, rate limit"]
    MW1 --> Routes["routes/<br/>public.js, admin.js"]
    Routes --> MW2["middleware/<br/>auth, validate (Zod), upload"]
    MW2 --> Ctrl["controllers/<br/>HTTP in, HTTP out"]
    Ctrl --> Svc["services/ and utils/<br/>pricing and quote logic"]
    Svc --> Models["models/<br/>Mongoose schemas"]
    Models --> DB[(MongoDB)]
    Ctrl -. errors .-> Err["middleware/errorHandler"]
```

| MVC role | Where it lives |
| --- | --- |
| **Model** | `server/src/models/` |
| **Controller** | `server/src/controllers/`, wired to URLs by `server/src/routes/` |
| **View** | `client/` and `admin/` (React) |

### Server folder map

```
server/src/
  app.js            Express app: security middleware, route mounting, error handlers
  server.js         Entry point: connects to MongoDB, then starts listening
  config/           env.js (typed environment variables), db.js (Mongoose connection)
  routes/           public.js (/api/*) and admin.js (/api/admin/*)
  middleware/       auth, validate, rateLimit, upload, errorHandler
  controllers/      auth, products, cart, orders, reviews, payments, misc, admin
  services/         quote.js (priced cart from database prices), mailer.js (the only SMTP code),
                    emailTemplates.js (order to subject/text/html), orderEmails.js (confirmation and shipped)
  utils/            pricing.js (totals), schemas.js (Zod), ApiError, asyncHandler, dto
  models/           User, Product, Order, PaymentScreenshot, Coupon, Review, Subscriber, Settings, Counter
  seed/             seed.js: products, coupons, settings and the first admin
  tests/            pricing.test.js, emailTemplates.test.js, api.test.js (run with node --test)
```

## 4. Front-end architecture

Both front ends are React SPAs built with Vite and use client-side routing.

**Storefront (`client/src/`)**

| Folder | Purpose |
| --- | --- |
| `pages/` | One component per route: Home, Shop, Product, Cart, Checkout, OrderDone, Track, Account, Auth, Ingredients |
| `whatsapp.js` | Builds the pre-filled "Order on WhatsApp" message from the server quote. See [decision 0007](./decisions/0007-whatsapp-order-is-a-chat-not-an-order.md). |
| `components/` | Shared pieces: Header, Footer, CartDrawer, ProductCard, Bottles, SearchOverlay, IngredientPanel and others. `pour/` holds the home-page oil animation |
| `context/` | `ShopContext` (cart state, saved in `localStorage`) and `AuthContext` (current user) |
| `api.js` | The only place that calls the API |
| `data/ingredients.js` | Static content for the Ingredients page and home highlights, including evidence labels and source links |
| `lib/motion.js` | GSAP, ScrollTrigger and Lenis setup, plus shared motion hooks. See [decision 0010](./decisions/0010-storefront-motion-and-design-system.md). |
| `styles/` | `base.css` (tokens, type, buttons, forms), `shell.css` (header, footer) and one file per area: `home`, `shop`, `ingredients`, `account` |

**Admin (`admin/src/`):** `pages/` for Login, Overview, Orders, Products, Coupons, Reviews, Customers and Settings, plus `auth.jsx`, `api.js` and shared `components/ui.jsx`.

**Design rule:** UI components never compute money. They display what the API returns.

## 5. Data model

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    USER ||--o{ REVIEW : writes
    PRODUCT ||--o{ REVIEW : receives
    ORDER ||--o{ PAYMENT_SCREENSHOT : "proved by"
    PRODUCT ||--o{ ORDER_ITEM : "sold as"
    ORDER ||--|{ ORDER_ITEM : contains
    COUPON ||--o{ ORDER : "applied to"
```

| Collection | Key fields and notes |
| --- | --- |
| **User** | name, email (unique), password hash, `role` (`customer` or `admin`), phone, saved addresses, `tokenVersion` |
| **Product** | slug, name, size, category, price, oldPrice, images, stock, isActive, rating average and count |
| **Order** | order number, optional user (guests can order), items with **price at time of purchase**, customer and shipping details, payment method and status, order status with history, subtotal, discount, shipping fee, total |
| **Coupon** | code, percent or fixed, minimum subtotal, expiry, usage limit, used count, active flag |
| **PaymentScreenshot** | order, orderNumber, where the image is stored, who attached it (empty when the customer sent it) and a hash that spots a reused image. The image itself is in private storage, see 7.5. |
| **Review** | product, user, rating, comment, moderation status (pending, approved, rejected) |
| **Subscriber** | unique email for the newsletter |
| **Settings** | single document: shipping fee, free-shipping threshold, bank details, store contact info |
| **Counter** | sequence counter used to generate order numbers like `EP-000123` |

Order lines store the **price at time of purchase**, so old orders stay correct after prices change.

## 6. Security architecture

| Concern | How it is handled |
| --- | --- |
| **Authentication** | JWT stored in an **httpOnly cookie** (not readable by JavaScript). Passwords hashed with bcrypt. |
| **Separate sessions** | Customers use cookie `ep_token` (7 days, signed with `JWT_SECRET`). Staff use cookie `ep_admin` (signed with `JWT_ADMIN_SECRET`; ends after 30 minutes without activity and at most 12 hours after login). A customer session cannot become an admin session. |
| **Password change** | Needs the current password. It raises the user's `tokenVersion`, which ends every other session for that account; the browser making the change gets a fresh cookie. See [decision 0006](./decisions/0006-revoke-sessions-on-password-change.md). |
| **Authorization** | `requireAdmin` re-reads the user and their role from the database on every request, never trusting the token alone. All `/api/admin/*` routes sit behind it. |
| **Input validation** | Every write route validates its body with **Zod** schemas. |
| **Injection** | `express-mongo-sanitize` strips `$` and `.` operators from input. |
| **Search engines** | `useSeo` sets each page's title, description and canonical link, and marks private pages (cart, checkout, account, login, tracking) `noindex`. Product pages add schema.org product data. `GET /api/sitemap.xml` lists the shop pages and active products. See [decision 0008](./decisions/0008-seo-without-server-rendering.md). |
| **HTTP hardening** | `helmet` headers, CORS allow-list (`CLIENT_URLS`), JSON body limit of 100 kB. |
| **Abuse control** | `express-rate-limit` on the API generally and more strictly on login, order and tracking routes. |
| **Secrets** | Environment variables only. `.env` is never committed. |

## 7. Key design decisions

### 7.1 The server never trusts prices from the browser
The browser sends only product slugs and quantities (plus an optional coupon code). `services/quote.js` loads real prices from MongoDB and `utils/pricing.js` calculates subtotal, discount, shipping and total. The **same code** serves the cart preview (`POST /api/cart/quote`) and order creation (`POST /api/orders`), so the total shown is the total charged.

### 7.2 Stock and coupons are updated atomically
When an order is placed, stock is reduced with a conditional update (decrement only if `stock >= qty`). Two simultaneous orders cannot both take the last bottle. Coupon usage is reserved the same way. If any step fails, reserved stock and coupon usage are **rolled back**.

### 7.3 Guest checkout is supported
`user` on an order is optional. Guests can order and later track by order number and phone through `GET /api/orders/track`.

### 7.4 One origin in development
Vite proxies `/api` and `/uploads` to the server, so the browser sees a single origin. Cookies work without CORS or cross-site cookie settings.

### 7.5 Image storage
Uploads go to Cloudinary when its credentials are set, otherwise to `server/uploads/`. Free hosts erase local disks on redeploy, so use Cloudinary in production.

Payment screenshots show bank details, so they are kept apart (`services/privateImages.js`). In Cloudinary they go to the `payment-screenshots` folder as "authenticated" images, which can't be opened by their plain address. `GET /api/admin/screenshots/:id/image` checks the admin login and redirects to a signed link that expires after 5 minutes. Without Cloudinary they are saved in `server/private-uploads/`, which is never served directly.

Customers send a screenshot with `POST /api/orders/payment-proof` (order number, phone, image; 3 per order, rate limited). It only sets `proofStatus: "review"` on the order. The order becomes paid when an admin approves it through `POST /api/admin/orders/:id/payment-review`; a rejection keeps it unpaid and stores a reason the customer sees.

### 7.6 Order emails are optional and never block an order
Customers who leave an email address get a confirmation when the order is placed and a "shipped" email when an admin moves it to `shipped`, and one with the reason when a payment screenshot is rejected. `services/mailer.js` is the only code that talks to SMTP. It never throws, and the controllers do not wait for it, so a mail outage cannot fail an order or a status change. With no `SMTP_*` settings the emails are skipped. The "shipped" email is sent only on a real change of status, never when an order is saved again. The tracking link in an email holds the order number only; the customer types their phone number on the Track page, which pre-fills the order number from `?orderNumber=`. See [decision 0005](./decisions/0005-fire-and-forget-order-emails.md).

## 8. API surface

All endpoints are JSON. Public routes are mounted at `/api`, admin routes at `/api/admin`.

**Public and customer**

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | none | Server and database status |
| GET | `/api/settings` | none | Public store settings |
| GET | `/api/products`, `/api/products/:slug` | none | Catalog, search, filters, product page |
| GET / POST | `/api/products/:slug/reviews` | POST needs login | Read approved reviews, post a review |
| POST | `/api/cart/quote` | none | Server-calculated totals |
| POST | `/api/coupons/validate` | none | Check a coupon |
| POST | `/api/orders` | optional | Place an order |
| GET | `/api/orders/track` | none | Guest tracking |
| GET | `/api/orders/mine` | login | Order history |
| POST | `/api/auth/forgot-password` | none | Email a 30-minute, single-use reset link (customers only) |
| POST | `/api/auth/reset-password` | reset token | Set a new password and sign out other sessions |
| POST | `/api/newsletter` | none | Subscribe; emails the welcome code once per address (20/hour per IP); copied to the Brevo list if `BREVO_API_KEY` and `BREVO_LIST_ID` are set |
| GET | `/api/ready` | none | 200 only when the database answers, otherwise 503 |
| POST / GET / PATCH | `/api/auth/register`, `login`, `logout`, `me`, `profile`, `password` | varies | Accounts |

**Admin** (all behind `requireAdmin` except login)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/admin/auth/login`, `logout`, `GET /auth/me`, `POST /auth/password`, `GET /sitemap.xml` |
| Dashboard | `GET /api/admin/stats` |
| Products | CRUD on `/api/admin/products`, `POST /api/admin/upload` |
| Orders | `GET /api/admin/orders`, `GET /:id`, `PATCH /:id` (status) |
| Coupons | CRUD on `/api/admin/coupons` |
| Payment screenshots | `GET` / `POST /api/admin/orders/:id/screenshots`, `GET /api/admin/screenshots/:id/image`, `DELETE /api/admin/screenshots/:id` |
| Reviews | `GET`, `PATCH /:id` (moderate), `DELETE /:id` |
| Customers | `GET /api/admin/customers` |
| Settings | `GET`, `PUT /api/admin/settings` |
| Subscribers | `GET /api/admin/subscribers/export` (CSV) |

## 9. Request flow example: placing an order

```mermaid
sequenceDiagram
    actor C as Customer
    participant S as Storefront (React)
    participant A as API (Express)
    participant D as MongoDB

    C->>S: Review cart, enter details
    S->>A: POST /api/cart/quote (slugs, qty, coupon)
    A->>D: Load products, coupon, settings
    A-->>S: Priced cart (server totals)
    C->>S: Place order
    S->>A: POST /api/orders
    A->>A: Validate input (Zod), rebuild quote
    A->>D: Decrement stock if available, reserve coupon
    alt a step fails
        A->>D: Roll back stock and coupon
        A-->>S: Error
    else success
        A->>D: Save order with order number
        A-->>S: Order confirmation
    end
```

## 10. Configuration and environments

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET`, `JWT_ADMIN_SECRET` | Separate signing keys for shop and admin sessions |
| `ADMIN_IDLE_MINUTES` | Minutes without activity before an admin is logged out (default 30) |
| `CLIENT_URLS` | Comma-separated front-end origins allowed by CORS |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | Cookie behaviour (strict defaults in production) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin, created by `npm run seed` |
| `CLOUDINARY_*` | Optional image hosting |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Optional. Outgoing mail server for order emails (for example Brevo's free SMTP relay). Without them, emails are skipped. |
| `MAIL_FROM` | Sender shown on order emails, for example `Emblic Plus <orders@yourdomain.pk>` |
| `SHOP_URL` | Public storefront address, used for the "Track your order" link in emails and for the addresses in the sitemap |

The API refuses to start in production with default JWT secrets. The first admin is created only by the seed script, never through a public endpoint.

## 11. Testing

Run `npm test` from the project root (uses Node's built-in test runner). Current tests cover the pricing logic (`pricing.test.js`), the email templates and the mailer's never-throw rule (`emailTemplates.test.js`), and API behaviour including order emails with a fake mail transport (`api.test.js`, needs `TEST_MONGODB_URI`).

## 12. Deployment architecture

```mermaid
flowchart LR
    Browser --> Shop["Cloudflare Pages<br/>emblicplus.com"]
    Browser --> Admin["Cloudflare Pages<br/>admin.emblicplus.com"]
    Browser -- "credentialed HTTPS" --> API["Render web service<br/>api.emblicplus.com"]
    API --> Atlas[(MongoDB Atlas)]
    API --> Cloudinary[(Cloudinary)]
    API -- "SMTP 2525" --> Brevo[(Brevo)]
```

Hostinger holds the domain registration; Cloudflare holds DNS. The reasoning is in [decision 0009](./decisions/0009-deployment-hosting.md), and every dashboard step is in the [deployment checklist](./PRODUCTION_DEPLOYMENT_CHECKLIST.md).

### Builds
| Service | Root directory | Build | Output / start |
| --- | --- | --- | --- |
| Pages (shop) | `client` | `npm run build` | `dist` |
| Pages (admin) | `admin` | `npm run build` | `dist` |
| Render (API) | `server` | `npm ci --omit=dev` | `npm start` |

Render settings are in [`render.yaml`](../render.yaml). Neither Pages project has a top-level `404.html`, so Pages serves `index.html` for unknown paths and refreshing `/shop` or `/orders/:id` works. Adding a `404.html` would break this. Response headers are in each app's `public/_headers`.

### Environment variables
| Where | Variables |
| --- | --- |
| Both Pages projects (build time) | `VITE_API_URL=https://api.emblicplus.com` |
| Shop Pages project, optional | `VITE_GA_ID=G-…` turns on Google Analytics 4 (`client/src/lib/analytics.js`) |
| Render, in `render.yaml` | `NODE_ENV`, `NODE_VERSION`, `CLIENT_URLS`, `SHOP_URL`, `COOKIE_SAMESITE`, `COOKIE_SECURE`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` |
| Render, typed in the dashboard | `MONGODB_URI`, `JWT_SECRET`, `JWT_ADMIN_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SMTP_USER`, `SMTP_PASS` |
| Only on your computer, for seeding | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` |

Render sets `PORT` itself.

### Release process
Work on a branch, run `npm test` and `npm run build`, review, then merge to `main`. The hosts deploy from `main`. Roll back from the host's deploy history. A database change is not undone by a code rollback.

### Database and backups
Use a database named `emblic-plus` and a user limited to it. Seed once from your own computer. Free clusters have no dependable backups: take a `mongodump` at least weekly and before risky changes, keep it encrypted and outside the repository, and test a restore into a local database. Cloudinary images are not part of that dump.

### Security notes
- Secrets live only in host dashboards and a password manager.
- The admin address is public; the protection is the admin login. Cloudflare Access can be added in front of it.
- Rate limits are per client IP and rely on `trust proxy`. Confirm after deployment that two networks get separate limits.

## 13. Known limitations and future work

- There is no "forgot password" reset; changing a password needs the current one.
- Payments are manual (cash on delivery, bank transfer); there is no payment gateway yet.
- No automated tests yet for the React front ends.
- Ingredient content lives in a static file (`client/src/data/ingredients.js`), not in the database, so editing it needs a redeploy.
- Emails are sent only for "order placed" and "shipped". There is no retry queue: if the mail server is down at that moment, that email is lost (see decision 0005). Cancelled and delivered emails, and abandoned-cart reminders, are not built.

## 14. Glossary

| Term | Meaning |
| --- | --- |
| **MERN** | MongoDB, Express, React, Node.js |
| **SPA** | Single-page application: the browser loads once, then fetches data from the API |
| **REST API** | HTTP endpoints that exchange JSON |
| **MVC** | Model-View-Controller separation of data, logic and presentation |
| **JWT** | JSON Web Token, a signed token used to identify a logged-in user |
| **ADR** | Architecture Decision Record, a short note explaining one decision (see `decisions/`) |
