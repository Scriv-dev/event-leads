# Hire booking app (first version)

Online booking for a bouncy castle hire company. It's the core of the system planned in [`../planning/`](../planning/).

## What it does

**For parents**
- Enter a postcode first, then see every inflatable with the **full price, including delivery and VAT**. Nothing gets added at checkout, and there are no card fees.
- A calendar crosses out dates that are already booked, so parents never pick a date and then find it's taken.
- Clear messages explain why a date or postcode won't work: past date, too far ahead, outside the delivery area, or under the minimum order.
- The hire agreement has a site checklist (surface, space, power) and is signed by typing their name.
- Pay a deposit by card through Stripe. The card is saved and the balance is taken automatically before the party. If the bank asks the customer to confirm, they get a payment link.

**For the hire company** (`/admin`, username `admin`)
- A diary of upcoming bookings grouped by day, ready to use as a delivery sheet.
- What's paid and what's due, with a "Take balance now" button and cancellations.
- Inflatables with prices, how many of each you own, and **PIPA test expiry**. An inflatable can't be booked for a date after its test runs out.
- Delivery areas by postcode (e.g. S66, S60), each with its own delivery charge and minimum order.
- Deposit %, balance timing, cancellation and weather rules as set options, not free text. The [hire terms page](src/app/terms/page.tsx) is generated from these settings, so the wording always matches what the system does.

**Underneath**
- Double bookings are impossible: the availability check and the booking are saved in one locked database step.
- An unpaid booking holds the date for 30 minutes, then frees it.

## Run it

```bash
cd booking-app
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD; Stripe keys optional
npm run dev                  # http://localhost:3000
npm test                     # 16 tests for pricing, dates and double bookings
```

The demo data (four inflatables and three South Yorkshire delivery areas) loads the first time it runs. The database is a single file at `data/app.db`; delete it to start again.

**Without Stripe keys** the app runs in test mode: bookings are confirmed and clearly marked "simulated", and no money moves.
**With Stripe test keys** (`STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` for the webhook at `/api/stripe/webhook`), deposits go through Stripe's test checkout.

## Changing the look

All styling is in [`src/app/globals.css`](src/app/globals.css). Colours, fonts and corner rounding are variables at the top, so a redesign can start there without touching the booking logic.

## Not built yet

- More than one hire company per installation (it's one business for now)
- Taking the balance automatically on schedule (the code to charge it is there; it needs a daily job)
- Emails and texts (confirmations, reminders)
- Extras and bundles in one booking, time slots, multi-day hire
- Website pages beyond booking, and moving firms over from other systems
- Automatic PIPA checks through PIPA's API, and wind warnings
- VAT invoices, Xero, and a driver app

## Before real use

- Stripe payments are written to Stripe's documented approach but **have not been run against Stripe** yet, because this session couldn't reach Stripe. Test with Stripe test keys first.
- The hire terms are a template: have them checked by a solicitor.
- Add a cookie banner and privacy policy before adding any analytics.

## Screenshots

`docs/screenshots/`: home, prices for a postcode, booking form, confirmation, admin diary, admin setup, and mobile.
