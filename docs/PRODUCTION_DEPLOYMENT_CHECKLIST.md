# Production deployment checklist

Do the steps in order. Never paste a password or key into this file, the repository or a chat.
Menu names change. Steps marked † were not checked against the provider's current documentation.

## 1. Publish and merge the code

- [ ] Done
- **Service:** GitHub †
- **Path:** Repository → Pull requests → New pull request
- **Setting:** Merge `deploy/production-setup` into `main`
- **Value:** Only after you have reviewed the changes
- **Get it from:** The patch or project delivered with this checklist
- **Verify:** `main` contains `render.yaml`

## 2. Add the domain to Cloudflare

- [ ] Done
- **Service:** Cloudflare
- **Path:** Dashboard → Domains → Onboard a domain
- **Setting:** Add the zone, then compare its DNS records with Hostinger's
- **Value:** `emblicplus.com`, Free plan. Copy every existing record, especially **MX and TXT** for email
- **Get it from:** Hostinger → DNS → `emblicplus.com`
- **Verify:** Cloudflare lists the same records and shows two nameservers

## 3. Point the domain at Cloudflare

- [ ] Done
- **Service:** Hostinger
- **Path:** Dashboard → DNS (or Manage beside the domain) → DNS / Nameservers → Change Nameservers
- **Setting:** First turn DNSSEC off if it is on, then replace the nameservers
- **Value:** The two Cloudflare nameservers, copied exactly
- **Get it from:** Step 2
- **Verify:** The domain shows **Active** in Cloudflare (up to 24 hours)

## 4. Create the database cluster

- [ ] Done
- **Service:** MongoDB Atlas †
- **Path:** Project → Clusters → Build a Cluster
- **Setting:** Tier and region
- **Value:** Free (or a paid tier for backups), AWS Singapore
- **Get it from:** Same region as the API
- **Verify:** Cluster status is healthy

## 5. Create the database user

- [ ] Done
- **Service:** MongoDB Atlas †
- **Path:** Security → Database & Network Access → Database Users → Add New Database User
- **Setting:** Password user with `readWrite` on one database
- **Value:** Database `emblic-plus`; a generated password of 32+ letters and digits
- **Get it from:** Your password manager
- **Verify:** User is listed with `readWrite@emblic-plus`

## 6. Copy the connection string

- [ ] Done
- **Service:** MongoDB Atlas †
- **Path:** Clusters → Connect → Drivers
- **Setting:** Build `MONGODB_URI`
- **Value:** Insert the password and add the database name before `?`: `...mongodb.net/emblic-plus?retryWrites=true&w=majority`
- **Get it from:** The Connect dialog
- **Verify:** It contains `/emblic-plus?`. Keep it in your password manager

## 7. Get image storage credentials

- [ ] Done
- **Service:** Cloudinary
- **Path:** Console → Settings → API Keys (cloud name is on the Dashboard)
- **Setting:** Three values
- **Value:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Get it from:** That page
- **Verify:** All three saved in your password manager

## 8. Authenticate the sending domain

- [ ] Done
- **Service:** Brevo and Cloudflare DNS
- **Path:** Brevo → account menu → Settings → Senders, Domains, IPs → Domains → Add a domain
- **Setting:** Brevo code, DKIM and DMARC records
- **Value:** Exactly what Brevo shows. Keep any mail CNAMEs **DNS only**. If a DMARC record already exists, do not add a second
- **Get it from:** Brevo
- **Verify:** Brevo shows the domain as authenticated (up to 48 hours)

## 9. Add the sender

- [ ] Done
- **Service:** Brevo †
- **Path:** Settings → Senders, Domains, IPs → Senders → Add a sender
- **Setting:** From address
- **Value:** `Emblic Plus <no-reply@emblicplus.com>`
- **Get it from:** Matches `MAIL_FROM` in `render.yaml`
- **Verify:** Sender is listed as verified

## 10. Create the SMTP key

- [ ] Done
- **Service:** Brevo †
- **Path:** Settings → SMTP & API → SMTP
- **Setting:** Login and new SMTP key
- **Value:** `SMTP_USER` = the SMTP login shown; `SMTP_PASS` = the new SMTP key (not the account password, not an API key)
- **Get it from:** That page
- **Verify:** Both saved in your password manager

## 11. Check IP blocking for SMTP

- [ ] Done
- **Service:** Brevo
- **Path:** Settings → Security → Authorized IPs
- **Setting:** Blocking unauthorized IP addresses → SMTP keys
- **Value:** Deactivated, or every Render outbound range authorized first
- **Get it from:** Step 16 for the ranges
- **Verify:** The order email in step 25 arrives

## 12. Generate the signing secrets

- [ ] Done
- **Service:** Your computer
- **Path:** Terminal
- **Setting:** Run twice
- **Value:** `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` — one for `JWT_SECRET`, one for `JWT_ADMIN_SECRET`
- **Get it from:** The command output
- **Verify:** Two different 96-character strings saved in your password manager

## 13. Create the API service

- [ ] Done
- **Service:** Render †
- **Path:** Dashboard → New → Blueprint → connect the GitHub repository
- **Setting:** Branch `main`; fill every value Render asks for
- **Value:** `MONGODB_URI`, both JWT secrets, the three Cloudinary values, `SMTP_USER`, `SMTP_PASS`
- **Get it from:** Steps 6, 7, 10, 12
- **Verify:** Service `emblic-plus-api` exists. The first deploy may fail until step 16

## 14. Check the fixed settings

- [ ] Done
- **Service:** Render †
- **Path:** `emblic-plus-api` → Environment and Settings
- **Setting:** Values from `render.yaml`
- **Value:** `NODE_ENV=production`, `SMTP_PORT=2525`, `COOKIE_SAMESITE=lax`, health check path `/api/ready`; do not add `PORT`
- **Get it from:** `render.yaml`
- **Verify:** They match

## 15. Decide the instance plan

- [ ] Done
- **Service:** Render †
- **Path:** `emblic-plus-api` → Settings → Instance Type
- **Setting:** Plan
- **Value:** Free for testing; paid before taking real orders (free services sleep)
- **Get it from:** Your budget
- **Verify:** The chosen plan is shown

## 16. Allow the API to reach the database

- [ ] Done
- **Service:** Render, then MongoDB Atlas
- **Path:** Render: service → Connect → Outbound. Atlas: Database & Network Access → IP Access List → Add IP Address
- **Setting:** Add each Render range
- **Value:** Every range listed. Not `0.0.0.0/0`
- **Get it from:** Render's Outbound tab
- **Verify:** Redeploy in Render; the logs show `MongoDB connected: .../emblic-plus`

## 17. Seed the database once

- [ ] Done
- **Service:** Your computer and Atlas
- **Path:** Atlas: IP Access List → Add IP Address → your current IP, temporary (6 hours). Terminal: project folder
- **Setting:** Run the seed with production values set only in this terminal
- **Value:** bash: `export MONGODB_URI='...' ADMIN_NAME='...' ADMIN_EMAIL='...' ADMIN_PASSWORD='...'` then `npm ci --prefix server && npm run seed`. PowerShell: `$env:MONGODB_URI='...'` (same for the others). Never add `--fresh`. Close the terminal afterwards
- **Get it from:** Step 6; choose an admin password of 12+ characters
- **Verify:** Output shows `Admin created` and `Products: 4`. If it says the admin already exists, check you used the intended database

## 18. Add the API domain

- [ ] Done
- **Service:** Render and Cloudflare
- **Path:** Render: service → Settings → Custom Domains → + Add Custom Domain. Cloudflare: DNS → Records → Add record
- **Setting:** CNAME
- **Value:** Name `api`, target your `....onrender.com` address, **DNS only**. Delete any `AAAA` record for `api`
- **Get it from:** Render service page
- **Verify:** Render shows the certificate issued; `https://api.emblicplus.com/api/ready` returns `"ok":true`

## 19. Set the TLS mode

- [ ] Done
- **Service:** Cloudflare †
- **Path:** `emblicplus.com` → SSL/TLS → Overview
- **Setting:** Encryption mode
- **Value:** Full or Full (strict), never Flexible
- **Get it from:** —
- **Verify:** The mode is shown

## 20. Create the shop site

- [ ] Done
- **Service:** Cloudflare Pages
- **Path:** Workers & Pages → Create application → Continue to Pages → Import an existing Git repository
- **Setting:** Build settings
- **Value:** Production branch `main`; root directory `client`; build `npm run build`; output `dist`; variables `VITE_API_URL=https://api.emblicplus.com`, `NODE_VERSION=22`
- **Get it from:** This checklist
- **Verify:** Deploy succeeds and the `pages.dev` page loads (products will not load there: that address is not allowed by the API)

## 21. Create the admin site

- [ ] Done
- **Service:** Cloudflare Pages
- **Path:** Same path, a second project
- **Setting:** Build settings
- **Value:** As step 20 with root directory `admin`
- **Get it from:** This checklist
- **Verify:** Deploy succeeds

## 22. Attach the domains

- [ ] Done
- **Service:** Cloudflare Pages
- **Path:** Project → Custom domains → Set up a custom domain
- **Setting:** One domain per project
- **Value:** Shop: `emblicplus.com`. Admin: `admin.emblicplus.com`
- **Get it from:** —
- **Verify:** Both show Active and load over HTTPS. Refreshing `/shop` and `/orders` does not 404

## 23. Redirect www to the main domain

- [ ] Done
- **Service:** Cloudflare
- **Path:** Bulk Redirects (list, then rule); then DNS → Records
- **Setting:** Redirect and placeholder record
- **Value:** List entry: `www.emblicplus.com` → `https://emblicplus.com`, 301, preserve query string, subpath matching, preserve path suffix. Record: `A`, name `www`, `192.0.2.1`, **Proxied**
- **Get it from:** Cloudflare's Pages `www` guide
- **Verify:** `curl -I https://www.emblicplus.com/shop` returns 301 to `https://emblicplus.com/shop`

## 24. Fill in the store settings

- [ ] Done
- **Service:** Admin dashboard
- **Path:** `https://admin.emblicplus.com` → log in → Settings, then Products
- **Setting:** Shipping, bank and wallet details, WhatsApp number, contact email, real stock; change the admin password
- **Value:** Your real business details. The contact email must be an inbox you can receive
- **Get it from:** You
- **Verify:** Checkout shows them

## 25. Run the live checks

- [ ] Done
- **Service:** Browser and terminal
- **Path:** Shop, admin, terminal
- **Setting:** End-to-end test
- **Value:** Log in on shop and admin and refresh; upload a product image; place a cash-on-delivery order with your own email; move it to shipped; then cancel it
- **Get it from:** —
- **Verify:** Cookies show `Secure`, `HttpOnly`, `Lax`; image URL starts with `https://res.cloudinary.com`; both emails arrive; stock is restored; `/api/sitemap.xml` lists `https://emblicplus.com` URLs

## 26. Check rate limits see real visitors

- [ ] Done
- **Service:** Two networks
- **Path:** From Wi-Fi and from mobile data run `curl -sI https://api.emblicplus.com/api/settings`
- **Setting:** `ratelimit` response header
- **Value:** Each network has its own remaining count
- **Get it from:** —
- **Verify:** Requests from one do not lower the other. If they do, stop and fix `trust proxy` before launch

## 27. Set up backups

- [ ] Done
- **Service:** Your computer and Atlas †
- **Path:** Atlas: add a second user with `read` on `emblic-plus`; allow your IP temporarily
- **Setting:** Weekly dump
- **Value:** `mongodump --uri="<read-only URI>" --archive=emblic-YYYY-MM-DD.gz --gzip` — stored encrypted, outside the repository
- **Get it from:** MongoDB Database Tools
- **Verify:** Restore one into a local database: `mongorestore --uri=mongodb://127.0.0.1:27017 --archive=<file> --gzip`

## 28. Restrict the admin address (optional)

- [ ] Done
- **Service:** Cloudflare Zero Trust †
- **Path:** Access → Applications → Add → Self-hosted
- **Setting:** Allow only staff emails
- **Value:** `admin.emblicplus.com`, and the admin project's `pages.dev` address
- **Get it from:** Your staff list
- **Verify:** A private window asks for the Access login

## 29. Submit the sitemap (optional)

- [ ] Done
- **Service:** Google Search Console †
- **Path:** Add property → Domain (verify with a TXT record in Cloudflare) → Sitemaps
- **Setting:** Sitemap URL
- **Value:** `https://api.emblicplus.com/api/sitemap.xml`
- **Get it from:** —
- **Verify:** Status shows Success
