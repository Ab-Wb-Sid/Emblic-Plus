# 0005. Send order emails over SMTP, without waiting for them

- **Status:** Accepted
- **Date:** 2026-12-10

## Context
Customers should get an email when their order is placed and when it ships. Email is slow and unreliable compared with our own database: a mail server can be down, slow, or reject a message. The order itself (stock reserved, order saved) has already succeeded by the time we would send, so a mail problem must not turn into a failed order or an error page.

## Decision
- All mail goes through one module, `services/mailer.js`, using Nodemailer over plain SMTP, configured by environment variables. Any provider with SMTP (Brevo's free tier, for example) works.
- Controllers call `sendOrderPlacedEmail` and `sendOrderShippedEmail` without `await`, after the HTTP response is sent. These functions catch every error and only log it.
- With no SMTP settings, mail is skipped. The shop works exactly as before.
- The "shipped" email is sent only when an order's status actually changes to `shipped`.
- The tracking link in an email contains the order number only, never the phone number. The Track page pre-fills the order number from the link and the customer types the phone number.

## Alternatives considered
- **Wait for the email before answering the customer:** slower checkout, and a mail outage would break ordering.
- **Job queue or an "outbox" collection with retries:** the right answer at higher volume, but it adds a worker process and more moving parts than this project needs now.
- **A provider's HTTP API and SDK:** ties the code to one vendor. SMTP is supported everywhere.
- **Phone number in the tracking link:** one click to see the order, but phone numbers would end up in browser history, proxies and server logs.

## Consequences
- Ordering and status changes stay fast and cannot fail because of email.
- If the mail server is unreachable at that moment, the email is lost. Nothing retries it. The admin can still see the order, and the customer can still track it by order number and phone. Revisit with a queue or outbox if email becomes important to the business.
- Emails are tested with a fake transport, so the test suite never sends real mail.
