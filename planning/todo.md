# To do before we build

Tick items off as they're done (`- [x]`). Do them roughly in order: each stage feeds the next.

## 1. Talk to hire companies (most important)

- [ ] Pick 10–15 hire companies to contact from the lead lists: [`sheffield_leads.csv`](../sheffield_leads.csv), [`maltby_leads.csv`](../maltby_leads.csv) and [`leads.csv`](../leads.csv)
- [ ] Find out which booking system each one uses now. A footer saying "powered by" or a `bookingonline.co.uk` address means BCN.
- [ ] Have 5+ conversations using [customer-interviews.md](customer-interviews.md)
- [ ] Write up what they said: what annoys them, what they'd pay, and would they switch?
- [ ] Find 2–3 who'd try an early version for free or cheap

## 2. Decide what we're building

- [ ] Answer the questions in [decisions.md](decisions.md)
- [ ] Cut [features.md](features.md) down to a first version we could build in about 6–8 weeks
- [ ] Sketch the main screens on paper or as simple mock-ups. Three to start: the parent's booking page, the hire company's diary, and the hire company's settings.

## 3. Check the legal and safety side

- [ ] Ask PIPA whether a booking system may hold each hire company's PIPA API key to check safety tests automatically
- [ ] Read the CMA's price guidance (CMA209) on showing delivery in the headline price
- [ ] Get a template for terms and conditions checked by someone who knows consumer law: deposits, weather cancellations, damage
- [ ] Plan cookie consent and the privacy policy, covering UK GDPR and PECR
- [ ] Check the VAT rules for deposits and delivery charges

## 4. Business setup

- [ ] Choose a name and check that the domain and company name are free
- [ ] Decide on our pricing (see [decisions.md](decisions.md))
- [ ] Open a Stripe account in test mode to try out the deposit and balance flow
- [ ] Decide who builds what, and on what timeline

## 5. Build

- [x] Core booking system ([`booking-app/`](../booking-app/)): live availability, no double bookings, full price from the postcode, Stripe deposit plus balance, safety-test blocking, hire company diary and setup
- [ ] Try Stripe payments with real Stripe test keys
- [x] Emails and texts: confirmation, party reminder, balance receipt, balance link, new-booking alert to the hire company
- [x] Daily job to take balances automatically and send reminders
- [ ] Connect Resend (email) and Twilio (texts) and send test messages
- [ ] Set up a scheduler to run the daily job
- [x] Extras and packages (an inflatable plus extras for a set saving), with stock checks per day
- [x] Several inflatables in one booking, for one delivery charge
- [x] Two or more of the same inflatable in one booking, capped at how many the company owns and has free
- [x] Support more than one hire company: separate sites, logins, data and Stripe accounts, plus a platform page to add companies
- [x] Stripe Connect sign-up flow so hire companies connect their own Stripe account (needs real Stripe test keys to try for real)
- [x] Forgotten-password reset for hire companies
- [x] Hire companies' own domains (e.g. www.creamcastles.co.uk)
- [x] Five website templates, with each company's own colour, logo, headline and photos
- [ ] Choose hosting (UK or EU data centre) and put it online
- [ ] Show it to hire companies
- [x] AI help chat for hire companies: answers how-to questions, alerts the platform owner immediately about bookings or money
- [ ] Add an Anthropic API key and try the AI help chat for real
- [ ] Later: the same idea for parents' messages to hire companies (see [features.md](features.md))
