# Hire booking app (first version)

Online booking for bouncy castle hire companies. One installation runs any number of companies, each with its own site, admin login, products, delivery areas, bookings, messages and Stripe account. It's the core of the system planned in [`../planning/`](../planning/).

## What it does

**For parents**
- Enter a postcode first, then see every inflatable with the **full price, including delivery and VAT**. Nothing gets added at checkout, and there are no card fees.
- A calendar crosses out dates that are already booked, so parents never pick a date and then find it's taken.
- Clear messages explain why a date or postcode won't work: past date, too far ahead, outside the delivery area, or under the minimum order.
- The hire agreement has a site checklist (surface, space, power) and is signed by typing their name.
- Pay a deposit by card through Stripe. The card is saved and the balance is taken automatically before the party. If the bank asks the customer to confirm, they get a payment link.
- Emails and texts: a booking confirmation, a reminder 2 days before the party, a receipt when the balance is paid, and a secure link if the bank needs them to confirm the balance.

**For each hire company** (`/<company>/admin`, with its own password)
- A diary of upcoming bookings grouped by day, ready to use as a delivery sheet.
- What's paid and what's due, with a "Take balance now" button and cancellations.
- Inflatables with prices, how many of each you own, and **PIPA test expiry**. An inflatable can't be booked for a date after its test runs out.
- Delivery areas by postcode (e.g. S66, S60), each with its own delivery charge and minimum order.
- An email for every new booking, and an **Emails and texts** page showing everything sent to customers.
- Deposit %, balance timing, cancellation and weather rules as set options, not free text. The [hire terms page](src/app/terms/page.tsx) is generated from these settings, so the wording always matches what the system does.

**For you, the platform owner** (`/platform`)
- Add hire companies: name, web address (e.g. `/cream-castles`), email and their admin password, optionally with demo stock to start from.
- See each company's bookings count, and connect each company's own Stripe account (`acct_...`).

**Underneath**
- Every product, delivery area, booking and message belongs to one company, and every page, action and daily job only touches that company's rows.
- Company admins log in with a password (stored scrambled) and stay logged in for 14 days. One company's login can't open another's admin.
- Double bookings are impossible: the availability check and the booking are saved in one locked database step.
- An unpaid booking holds the date for 30 minutes, then frees it.

## Run it

```bash
cd booking-app
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and PLATFORM_PASSWORD; Stripe keys optional
npm run dev                  # http://localhost:3000, demo company at /demo
npm test                     # 65 tests: pricing, dates, double bookings, several inflatables (and two of the same), templates and uploads, extras and packages, messages, daily job, separate companies, password reset, own domains, help chat
```

The first time it runs, it creates a demo company at `/demo` with four inflatables and three South Yorkshire delivery areas. The database is a single file at `data/app.db`; delete it to start again. A database from the earlier single-company version must be deleted.

With `ROOT_DOMAIN=example.co.uk`, each company is also served at its own subdomain, e.g. `cream-castles.example.co.uk`.

**Own domains**: on `/platform`, set a company's own domain (e.g. `www.creamcastles.co.uk`). Once their domain's DNS points at this server, it shows their booking site.

**Card payments (Stripe Connect)**: each hire company clicks *Connect with Stripe* on their Card payments page, signs up with Stripe, and deposits then go straight into their own account. Set `PLATFORM_FEE_PENCE` to keep a fee from each deposit. In production, card bookings are refused until the company has connected.

**Website templates**: on *Website look*, each hire company picks one of five templates (Splash, Fresh, Midnight, Pastel, Carnival), sets its own colour, headline and "about us" text, and uploads a logo. Photos for each inflatable are uploaded on *Products, areas and settings*; until then the site shows drawings in the company's colours. Uploads are checked to be real images (no SVG) and capped at 3 MB. Screenshots 16-21.

**Several inflatables in one booking**: on any inflatable's page, customers can tick "Add another inflatable" to have more delivered on the same day for one delivery charge. Each one is checked for availability and safety tests, and counts as booked for that day. If the company owns more than one of something, customers can book two or more of the same one ("Another Superhero Castle", or a "How many" box), up to the number still free that day.

**Extras and packages**: on *Products, areas and settings*, hire companies add extras (generator, crash mats, popcorn machine, party bags...) with a price, how many they own (0 = no limit) and the most per booking. Customers tick them when booking, and the system never books more of an extra on one day than the company owns. Packages are an inflatable plus chosen extras for a set saving, shown on that inflatable's page. The demo company has five extras and a "Princess party package".

**Help chat with an AI assistant**: hire companies ask questions on their Help page. An AI assistant (Claude, via `ANTHROPIC_API_KEY`) answers how-to questions straight away, using a guide to the system and that company's own setup. Anything about a booking or money (and anything with money words in it, as a safety net) is flagged, and you're alerted immediately by email/text (`PLATFORM_ALERT_EMAIL`, `PLATFORM_ALERT_PHONE`). You answer from `/platform/support`; the company gets an email that you've replied. Without an API key, every message comes to you.

**Forgotten passwords**: the login page has a reset link. It's emailed to the company's bookings address, works once, and lasts an hour. Changing the password logs out every other device.

**Without Stripe keys** the app runs in test mode: bookings are confirmed and clearly marked "simulated", and no money moves.
**Emails and texts** are saved on the Emails and texts page but not sent until you add Resend (email) or Twilio (text) keys.

**The daily job** at `/api/cron/daily` takes balances that are due and sends party reminders. Set `CRON_SECRET` and have a scheduler call it once a day with `Authorization: Bearer <CRON_SECRET>`. It's safe to run more than once.

**With Stripe test keys** (`STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` for the webhook at `/api/stripe/webhook`), deposits go through Stripe's test checkout.

## Changing the look

All styling is in [`src/app/globals.css`](src/app/globals.css). Colours, fonts and corner rounding are variables at the top, so a redesign can start there without touching the booking logic.

## Not built yet

- Time slots and multi-day hire
- Website pages beyond booking, and moving firms over from other systems
- Automatic PIPA checks through PIPA's API, and wind warnings
- VAT invoices, Xero, and a driver app

## Before real use

- Emails and texts haven't been sent through Resend or Twilio yet (no keys here). Send a few test messages to your own phone and inbox first.
- The AI help assistant hasn't talked to Claude for real yet (no key here). Its requests were checked against a stand-in server.
- Stripe payments are written to Stripe's documented approach but **have not been run against Stripe** yet, because this session couldn't reach Stripe. Test with Stripe test keys first.
- The hire terms are a template: have them checked by a solicitor.
- Add a cookie banner and privacy policy before adding any analytics.

## Screenshots

`docs/screenshots/`: home, prices for a postcode, booking form, confirmation, admin diary, admin setup, mobile, emails and texts, the platform page, a company’s admin, the card payments page, the help chat, the support inbox, extras and packages, several inflatables in one booking, the five templates and the website look page.
