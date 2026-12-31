# Emblic Plus

Online shop and admin dashboard for **Emblic Plus**, a 100% natural hair oil brand in Pakistan. Built on the MERN stack: a React storefront, a separate React admin, and one Express API on MongoDB.

**Live shop:** [emblicplus.com](https://emblicplus.com)

![Scrolling the home page: the bottle tips over and oil pours down through the hair](docs/screenshots/pour.webp)

Scrolling tips the bottle. Once it has tipped, the oil pours by itself, runs down through her hair and is slowly absorbed.

[Screenshots](#screenshots) · [Features](#features) · [Tech stack](#tech-stack) · [Run it locally](#run-it-locally) · [Environment variables](#environment-variables) · [API](#api) · [Tests](#tests) · [Deployment](#deployment)

## Screenshots

### Shop

| Shop | Ingredients |
| --- | --- |
| ![Shop page with one bottle, twin pack and family pack](docs/screenshots/shop.webp) | ![Ingredients page, filtered by how well each one has been studied](docs/screenshots/ingredients.webp) |
| **Ingredient details with sources** | **Checkout** |
| ![Side panel for rosemary with benefits and research](docs/screenshots/ingredient-sources.webp) | ![Checkout form beside the order summary](docs/screenshots/checkout.webp) |

![The shop on a phone: home, oil pour, shop, ingredients and bag](docs/screenshots/phone.webp)

### Admin dashboard

![Admin overview with revenue, pending orders and stock](docs/screenshots/admin-overview.webp)

| Orders | Order and invoice |
| --- | --- |
| ![Order list with search, filters and statuses](docs/screenshots/admin-orders.webp) | ![Order page with status buttons, history and printable invoice](docs/screenshots/admin-order.webp) |

![The admin on a phone](docs/screenshots/admin-phone.webp)

<sub>All customers and orders shown are sample data.</sub>

## Features

**For customers**
- Shop, product pages with reviews, search, bag and checkout
- Cash on delivery, or bank transfer, JazzCash and Easypaisa
- Order on WhatsApp: the bag is sent as a ready-written message
- Order tracking with order number and phone, no account needed
- Accounts with saved address, order history and password reset
- 26 of the 35+ ingredients, each with its benefits, how well it has been studied, and links to the sources
- Newsletter sign-up with a first-order discount code

**For staff**
- Overview: revenue, 14-day chart, pending orders, units sold, low stock
- Orders: search, filters, status steps with notes, payment screenshots from customers to approve or reject, printable invoice
- Products: add, edit, hide, image uploads, stock and sale prices
- Coupons, review approval, customers, shipping rules, bank details and subscriber export

**Built in**
- The server sets every price. The browser only sends product and quantity.
- Stock is reserved with atomic updates, so the last bottle can't be sold twice.
- Customer and admin sessions are separate, in httpOnly cookies. Admins are logged out after 30 minutes without activity. Passwords are hashed with bcrypt.
- Input is validated with Zod. Helmet, a CORS allow-list and rate limits are on.
- Works from 360px phones up, by keyboard, and with reduced motion.

## Tech stack

| Part | Built with |
| --- | --- |
| Shop (`client/`) | React 18, Vite, React Router, GSAP + ScrollTrigger, Lenis, WebGL |
| Admin (`admin/`) | React 18, Vite, React Router, Recharts |
| API (`server/`) | Node.js, Express, Mongoose, Zod, JWT, Nodemailer, Multer |
| Data and services | MongoDB, plus optional Cloudinary (images) and Brevo (email) |

```mermaid
flowchart LR
    Customer([Customer]) --> Shop["client/<br/>:5173"]
    Staff([Staff]) --> Admin["admin/<br/>:5174"]
    Shop --> API["server/<br/>:5000"]
    Admin --> API
    API --> DB[(MongoDB)]
    API -.-> Cloudinary
    API -.-> Email["Email (SMTP / Brevo)"]
```

## Run it locally

You need **Node.js 20.19 or newer** (22 recommended) and **MongoDB**, either installed locally or a free [Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/Ab-Wb-Sid/Emblic-Plus.git
cd Emblic-Plus
npm run install:all
cp server/.env.example server/.env
```

Open `server/.env` and set the database address, two secrets and an admin password (see [below](#environment-variables)). Then:

```bash
npm run seed   # adds the products, coupons, settings and first admin
npm run dev    # starts the API, shop and admin together
```

| App | Address |
| --- | --- |
| Shop | http://localhost:5173 |
| Admin | http://localhost:5174 |
| API | http://localhost:5000/api/health |

Sign in to the admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`.

`npm run seed` is safe to run again: it only adds what is missing. To wipe products, coupons and orders on a **local** database and start over, run `npm run seed --prefix server -- --fresh`.

## Environment variables

Everything goes in `server/.env`. [`server/.env.example`](server/.env.example) lists every option.

| Variable | Needed | What it is |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Database connection string |
| `JWT_SECRET`, `JWT_ADMIN_SECRET` | Yes | Two different long random strings |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Yes | First admin login. Set the password before the first seed. |
| `ADMIN_IDLE_MINUTES` | Optional | Minutes without activity before an admin is logged out. Default 30. |
| `CLIENT_URLS` | Yes | Front-end addresses allowed to call the API |
| `SHOP_URL` | Production | Shop address used in emails and the sitemap |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | Production | Use `lax` and `true` over HTTPS |
| `SMTP_*`, `MAIL_FROM` | Optional | Order and account emails |
| `CLOUDINARY_*` | In production | Product photos and private payment screenshots. Without it, they are saved in `server/uploads/` and `server/private-uploads/`. |
| `BREVO_API_KEY`, `BREVO_LIST_ID` | Optional | Copies newsletter sign-ups to a Brevo list |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The front ends need `VITE_API_URL` (the API address) in production only. The shop also takes an optional `VITE_GA_ID` (Google Analytics 4 measurement ID, `G-…`). Never commit a `.env` file.

## Project structure

```
Emblic-Plus/
├── client/              Shop
│   └── src/
│       ├── components/  Shared pieces; pour/ holds the oil animation
│       ├── pages/       One file per page
│       ├── data/        Ingredients, policies, social links
│       ├── lib/         Animation and smooth-scroll setup
│       └── styles/      base.css is the design system
├── admin/               Dashboard
├── server/
│   └── src/             routes → middleware → controllers → services → models
└── docs/                Architecture, decisions, screenshots
```

Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for how it fits together and [`docs/decisions/`](docs/decisions/) for why it was built this way.

## API

All paths start with `/api`.

<details>
<summary><strong>Public and customer endpoints</strong></summary>

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/products`, `/products/:slug` | List (`category`, `sort`, `q`, `limit`) and details |
| GET, POST | `/products/:slug/reviews` | Read reviews; post one (signed in, delivered order) |
| POST | `/cart/quote` | Price a bag, with an optional coupon |
| POST | `/coupons/validate` | Check a coupon |
| POST | `/orders` | Place an order |
| GET | `/orders/track` | Track by `orderNumber` and `phone` |
| GET | `/orders/mine` | Signed-in customer's orders |
| POST | `/orders/payment-proof` | Send a payment screenshot for staff to check |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Account sessions |
| GET | `/auth/me` | Current customer |
| PATCH | `/auth/profile` | Update details and address |
| POST | `/auth/password`, `/auth/forgot-password`, `/auth/reset-password` | Change or reset a password |
| POST | `/newsletter` | Subscribe |
| GET | `/settings`, `/sitemap.xml` | Shop settings and sitemap |
| GET | `/health`, `/ready` | Server and database checks |

</details>

<details>
<summary><strong>Admin endpoints</strong></summary>

These start with `/api/admin` and need an admin session.

| Path | Purpose |
| --- | --- |
| `/auth/login`, `/auth/logout`, `/auth/me`, `/auth/password` | Admin session |
| `/stats` | Overview figures |
| `/products`, `/upload` | Products and images |
| `/orders`, `/orders/:id` | Orders and status changes |
| `/orders/:id/screenshots`, `/screenshots/:id` | Payment screenshots |
| `/orders/:id/payment-review` | Approve or reject a customer's screenshot |
| `/coupons` | Discount codes |
| `/reviews` | Review approval |
| `/customers` | Customer list |
| `/settings` | Shipping, contact and bank details |
| `/subscribers/export` | Newsletter list as CSV |

</details>

## Tests

```bash
npm test
```

This runs the tests that need no database. To run the full API suite, point it at a throw-away database:

```bash
# macOS / Linux
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/emblic-test npm test

# Windows PowerShell
$env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017/emblic-test"; npm test
```

> **Warning:** the full suite wipes the database in `TEST_MONGODB_URI`. Never use your real one.

## Deployment

The three parts deploy separately:

- **Shop and admin** are static sites. Build with `npm run build` in `client/` or `admin/` and publish `dist/`. Set `VITE_API_URL` to the API address.
- **API** runs on any Node.js host with `npm start` in `server/`. A [`render.yaml`](render.yaml) is included for Render.

In production, use new secrets, HTTPS cookies and your real addresses in `CLIENT_URLS` and `SHOP_URL`. The full setup is in [section 12 of the architecture](docs/ARCHITECTURE.md#12-deployment-architecture).
