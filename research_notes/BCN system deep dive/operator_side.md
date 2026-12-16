# Bouncy Castle Network (BCN): how the product works for hire operators (from BCN's own live pages, 16 Dec 2026)

**Method and scope.** On 16 December 2026 I fetched these with curl through the session proxy:
- www.bouncycastlenetwork.co.uk: home, about, more-about, team, booking-and-diary-systems, web-design, online-marketing, packages (5 pages), price-list, join, terms, contact, testimonials, starting-out-guides, portfolio and bounce-house-rental-software.
- pay.bookingonline.co.uk (the BouncyCastleHire.co.uk directory): home, about and register.

**Key methodological finding: the BCN site is served by country.** A first, sessionless request to www.bouncycastlenetwork.co.uk (and to www.bouncycastlenetwork.com, and to www.bookingonline.co.uk, which redirects to .com) returns the **US edition**. Its footer reads "© 2026 - Bouncy Castle Network US", with a +1 786 phone number and prices in USD. The join form calls a public endpoint, `/joinform/setcountry`, when a visitor picks a country. After I selected "United Kingdom" that way, the *same URLs* returned the **UK edition** (footer "Bouncy Castle Network GB", prices in GBP, UK phone 01706 249 004). This explains the earlier report's "£24.99–£99.99 vs $99 setup + $99/month" conflict: **both sets of figures are current. They are two regional editions of the same site.** In the citations below, "(UK edition)" means the page was fetched with the session country set to GB, and "(US edition)" means the default.

**Hosts I could not reach** (blocked by the proxy):
- bcnwebsites.co.uk, data-protection.bookingonline.co.uk (the privacy policy), themes.bookingonline.co.uk, starterthemes.bookingonline.co.uk and bcnpromo.co.uk.
- Operator demo sites on *.web1.bookingonline.co.uk.
- YouTube, Facebook and gov.uk.

Paths that returned 404: /news, /blog, /in-the-news and /shop (the "Shop" menu item goes elsewhere). robots.txt returned 404 and sitemap.xml returned a 500 error on bouncycastlenetwork.co.uk and .com.

---

## 1. Pricing and plans, exactly as shown on the live pricing and join pages

### Takeaway
BCN runs two price books. **UK (GBP):** Web Starter £24.99, Web Starter Plus £34.99, Quick Book £34.99, Mega Pack £69.99 ("most popular") and Premium Pack £99.99 a month. On top of that comes a one-off design fee: £99 for a template or £598.80 for a custom design (Quick Book has a £99 setup fee instead). Payment is by Direct Debit, with "no contracts", although the terms require 30 days' cancellation notice. **US (USD):** one package, "Reservation System + Website", at $99 a month plus a $99 template fee or a $799 custom design; Quick Book is $99 setup plus $99 a month. The UK price list says its prices include VAT, but the UK terms say fees exclude VAT. That inconsistency is unresolved.

### Cited Findings
**UK price list (UK edition)** — [Price list](https://www.bouncycastlenetwork.co.uk/price-list)
- The page says: "Prices are subject to change, and are shown including VAT." It continues: "First month is paid up front in addition to the design fee. Your direct debit will start a month after. No Contracts."
- Package prices:

| Package | Design or setup fee | Monthly fee |
|---|---|---|
| Web Starter | Template £99, or custom £598.80 | £24.99 |
| Web Starter Plus | Template £99, or custom £598.80 | £34.99 |
| Quick Book | Set-up fee £99 | £34.99 |
| Mega Pack ("MOST POPULAR PACKAGE") | Template £99, or custom £598.80 | £69.99 |
| Premium Pack | Template £99, or custom £598.80 | £99.99 |

- Design services and add-ons:
  - Website graphic banners: 1 for £60, or 3 for £120.
  - Animated video banners: 1 for £99, or 3 for £199.
  - Logo design: £60.
  - Template design swap: £99.
  - Custom design: £598.80.
  - "1hr Development Work": £60.
- Package changes:
  - Upgrade: free.
  - Downgrade: £60.
  - Transfer of ownership: £60.
  - Website reactivation: £99.
- Route planner upgrades:
  - 1 additional route planner vehicle: £120 a year.
  - 3 additional vehicles: £240 a year.
- Email: one domain and one email address are included in each package. Aliases are free. An extra inbox is £2 a month. Extra storage is £4 a month.
- Domains:
  - Extra .com: £24 setup plus £2 a month.
  - Extra .co.uk: £12 setup plus £1 a month.

**Join form API (UK selected)** — returns these packages ([Join](https://www.bouncycastlenetwork.co.uk/join), endpoint `/joinform/getpackagesforcountry`):

| Package | Monthly cost |
|---|---|
| Web Starter | 24.99 |
| Web Starter Plus | 34.99 |
| Quick Book | 34.99 |
| Mega Pack | 69.99 |
| Satellite Site | 45.99 |

- All of these have `SetupCost` 0.
- `TemplateCost` is 99, `CustomDesignCost` is 598.8 and `LogoCost` is 78.
- The currency symbol is £.
- Premium Pack is **not** offered in the self-serve UK join form.
- "Satellite Site" at £45.99 a month appears in the join form but not on the price list.
- The logo cost differs: **£78** in the join form against **£60** on the price list.

**Join form API (Ireland selected)** — returns the same five packages ([Join](https://www.bouncycastlenetwork.co.uk/join)):
- Each name carries a euro label, for example "Mega Pack - Monthly Cost: €69". The stored `MonthlyCost` values are 24.99, 34.99, 34.99, 74.99 and 45.99, so the Mega Pack value (74.99) does not match its €69 label.
- The symbol returned is $.
- Custom design is 799 and logo is 99.
- The embedded country list maps only GB to GBP. Every other country, Ireland included, maps to USD. The Irish pricing is therefore internally inconsistent.

**Prices quoted ex-VAT (UK edition)** — [Web design](https://www.bouncycastlenetwork.co.uk/web-design)
- The web design page says Web Starter starts "from as little as £20.83 + VAT per month" and Mega Pack is "£58.33 + VAT per month". Both are consistent with the VAT-inclusive £24.99 and £69.99. £598.80 is likewise £499 plus 20% VAT.

**Package pages (UK edition)** — each headline price matches the price list:
- Web Starter: "For just £24.99 per month" — [Web Starter](https://www.bouncycastlenetwork.co.uk/packages/web-starter)
- Web Starter Plus: £34.99 — [Web Starter Plus](https://www.bouncycastlenetwork.co.uk/packages/web-starter-plus)
- Quick Book: £34.99 — [Quick Book](https://www.bouncycastlenetwork.co.uk/packages/quick-book)
- Mega Pack: £69.99 — [Mega Pack](https://www.bouncycastlenetwork.co.uk/packages/mega-pack)
- Premium Pack: "For just £99 per month" (the price list says £99.99) — [Premium Pack](https://www.bouncycastlenetwork.co.uk/packages/premium-pack)

**US price list (US edition)** — [Price list](https://www.bouncycastlenetwork.co.uk/price-list)
- "First month is paid up front in addition to the design fee. Your ACH debit will start a month after. No Contracts."
- Quick Book: $99 setup plus $99 a month.
- Premium Pack ("most popular"): $99 template plus $99 a month.
- Premium with custom design: $799 plus $99 a month.
- Template swap: $99. Custom redesign: $799. Reactivation: $99.
- Extra inbox: $2 a month. Extra storage: "Included".
- Extra .com: $25 setup plus $3 a month.
- "Web Ad managment: $200".

**US join form and package page (US edition)**
- The join form offers only "Reservation System + Website" at $99 a month, with a $99 template, $799 custom design and $99 logo. It states: "Please note: Your first month and setup fees are to be paid now in USD." — [Join](https://www.bouncycastlenetwork.co.uk/join)
- The US package page says: "ALL for one single fixed price of just $99 per month. No Contracts!" — [Reservation System + Website](https://www.bouncycastlenetwork.co.uk/packages/premium-pack)

**Payment mechanics** — [Terms (UK edition)](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions); [Join](https://www.bouncycastlenetwork.co.uk/join)
- UK terms, clause 5.2: "All UK customers must pay through a monthly direct debit instruction, with payment dates on either the 1st, 7th, 15th or 21st of each month. International customers shall pay via GoCardless… Alternatively, international payments can be made through annual invoices."
- UK terms, clause 5.4: fees are "payable in GBP unless otherwise agreed", "non-cancellable and non-refundable", and "exclusive of value added tax".
- The join form collects the account name, sort code and account number, then redirects to set up the recurring payment. Its code refers to a "GoCardless URL". After the recurring payment is set up, the customer is "redirected to pay your one off setup fee".

**Price-rise clause** — [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- Clause 5.6: "The Supplier may increase Subscription Fees upon service of 30 days' notice prior to the expiry of the Initial Term or Renewal Period." This clause is in both editions.

**"Price unchanged" claim (US edition)** — [Booking and diary systems](https://www.bouncycastlenetwork.co.uk/booking-and-diary-systems)
- The US page claims "a great low monthly price that hasn't changed in 15 years!"

### Inferences
- The earlier "conflict" was an artefact of geo-serving or session state, not a repricing. A UK operator who lands on the site from a non-UK IP, or before choosing a country, sees USD prices.
- VAT is ambiguous. The UK price list says prices include VAT, while UK terms clause 5.4(d) says VAT is added on top. The ex-VAT figures on the web design page (£20.83 and £58.33) support the "including VAT" reading for the headline prices.
- The cheapest tier that takes online bookings is effectively **Mega Pack at £69.99 including VAT**, or Quick Book at £34.99 bolted onto an existing site. Web Starter and Web Starter Plus have no "Take Online Bookings" or "Check Live Availability" (see section 2).
- In year one, a UK Mega Pack on a template costs about £99 + 12 × £69.99 = **£938.88 including VAT**. On a custom design it costs about £1,438.68.

### Gaps
- The amount of the late-payment "administration charges" is not published. The terms say "Details… are available from the Supplier".
- The terms refer to an "Initial Term" set in the Order, but no page states its length. The "no contracts" marketing suggests it is monthly.
- I could not confirm why Premium Pack is missing from the UK self-serve join form. It may be sales-led only.
- The Satellite Site (£45.99) is not described on any page I fetched.
- The Irish euro pricing is internally inconsistent, as noted above.

---

## 2. Full feature list, and what each tier includes

### Takeaway
BCN publishes a feature checklist for each package, and each tier adds a clear block of features:
- **Web Starter** is a CMS website with at most 10 products.
- **Web Starter Plus** adds the back-office diary, SMS and email, and drop sheets, but **no online booking**.
- **Mega Pack** adds online booking, live availability, delivery options, discounts, packages, PayPal and Worldpay.
- **Premium** adds accessories, tax support, Worldpay/CardSave, venues, advanced user accounts and QR codes.

Marketing copy also claims route planning, a driver app with tracking, a customer portal, a holidays system, an inspection ("testing schedule") feature and income and expense tracking, but none of these appear as checklist rows. **No live page mentions Stripe, Square, Xero, QuickBooks or an API.** The terms name only PayPal and WorldPay.

### Cited Findings
**Web Starter** (27 checked items) — [Web Starter](https://www.bouncycastlenetwork.co.uk/packages/web-starter)
- Website and CMS: Content Management System; Fully Editable Site; "'Responsive' Mobile-Friendly Design"; Raw HTML Editing Mode; Unlimited Pages; Unlimited Product Categories; Supports Any Language; Customer Testimonials System.
- Hosting, domain and email: Professional Hosting; Free Domain Renewals (.co.uk & .com); Business-Class Email Address; Unlimited Email Forwarders; Error-Monitored Domain; Daily Website Backups; Free Automatic System Upgrades.
- Support: Live Chat Support; Support Ticket System; International Support; Live Visitor Tracking.
- Marketing: SEO Tools; Advanced SEO Tools; Social Media Integration; Promotional Tools; Directory Listing; Linkbuilding Ideas; Marketing Guides; Example Content Templates; Expert Marketing Advice; "'Insider Tips' Facebook Group".
- The limit: "**Maximum 10 Products (1 Image per Product)**". The page says Web Starter sites "may feature less than 10 products".

**Web Starter Plus** adds these to Web Starter — [Web Starter Plus](https://www.bouncycastlenetwork.co.uk/packages/web-starter-plus)
- Diary: Unlimited Bookings & Customers; Day-by-day Diary View; Calendar / List Views; Google / iPhone Calendar Integration.
- Exports and documents: Unlimited Excel Exports; Google Documents Export Support; "Drop Sheet Creation with Google Maps".
- Messaging: Email Template & Tracking System; Text Message Support; Email & Text Scheduling; Newsletter System; Authenticated SMTP Support.
- Support: Unlimited Phone Support.
- It still has **no** "Take Online Bookings" or "Check Live Availability". The page says the package "allows you to maintain hands-on control of your bookings and keeps this separate from the activity on your website".

**Mega Pack** adds these to Web Starter Plus — [Mega Pack](https://www.bouncycastlenetwork.co.uk/packages/mega-pack)
- Online booking: Take Online Bookings; Check Live Availability; Customisable Booking Questions; Packages Support; "Velcro Units Support".
- Delivery and pricing: Advanced Delivery Options; Advanced Discounts & Surcharge Settings; Flexible Discount Codes; Royal Mail Postcode Lookups.
- Payments: Paypal Integration; Worldpay Integration.
- Customers and messaging: Bulk Email / Texting System; Customer Blacklist.
- Scale and listing: Unlimited Products; Multi-Site Shared Databases; Upgraded Directory Listing.
- Its copy says: "Manage your bookings, delivery areas, confirmations, clients, invoicing, payments, drop sheets, holidays, testing schedule, marketing and much more". It also mentions "logo design" and "access to our hidden business groups and guides".

**Premium Pack** adds these to Mega Pack — [Premium Pack (UK)](https://www.bouncycastlenetwork.co.uk/packages/premium-pack)
- Products and layout: Accessories; Linked Products ("You might also like.."); Premium Castle Layout; Category / Castle-Specific Questions.
- Payments, tax and invoicing: "Worldpay / CardSave Support"; Tax Support; Booking Invoice IDs.
- Admin: Advanced User Accounts; Calendar Day Notes; Venues System; Enquiry Reply Support; Send Emails As PDFs; QR Codes.
- Social and testimonials: Star ratings in testimonials; Facebook post embeds in testimonials; Facebook Share Links On 'Thanks For Booking' Page.
- The page says Premium is "for national hirers or those companies with hundreds of products, multiple vehicles and multiple websites… an extension of the Mega Pack".

**Quick Book** (39 items) — [Quick Book](https://www.bouncycastlenetwork.co.uk/packages/quick-book)
- It includes the booking engine and diary features: online booking, live availability, delivery options, discounts, packages, PayPal and Worldpay, SMS and email, drop sheets, and the upgraded directory listing.
- It has no website CMS items. It "plugs into your existing website with ease… with just a few lines of code".

**Home page claims (UK edition)** — [Home](https://www.bouncycastlenetwork.co.uk/)
- Features named: "live reservation system, online chat, inventory management, advanced package building, discounts and voucher systems, automated confirmations and delivery areas, intelligent route planning with driver app and tracking".
- Business tools: "keep track of your incomings and outgoings, analyse a range of statistics".

**Home page claims (US edition)** — [Home](https://www.bouncycastlenetwork.co.uk/)
- "UNLIMITED Web Pages… Bookings… Inventory… Users… Support".
- "FREE Domain Name, FREE 25GB Email Account, FREE… Hosting, FREE SSL".
- "Driver App, Routing, Online Payments, SMS & Email confirmations, Peer Group Support, Bundles Management".
- "available in over 50 gorgeous variations". The US join form lists about 65 named themes, including hot-tub, photo-booth and corporate themes.

**US bounce-house software page** — [Bounce house rental software](https://www.bouncycastlenetwork.co.uk/bounce-house-rental-software)
- It claims "an advanced inventory management system, a customer portal, a holidays system, discount codes" and "advanced reporting and analytics tools".

**Route planner** — [Price list (UK)](https://www.bouncycastlenetwork.co.uk/price-list)
- Route planning is priced per vehicle: "1 x Additional route planner vehicle: £120 (yearly)". So a base allowance of vehicles is included and extra vehicles are paid add-ons.

**Payments** — [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- Clause 13.2: "Websites enable Customers to manage online payments through a variety of payment platforms, including PayPal or WorldPay… money is paid directly into the Customer's relevant account without any involvement or responsibility on the part of the Supplier."
- The same clause bars hosting card data: "The Customer agrees not to use the Services… to host sensitive data, such as credit or debit card details".

**Stated platform stats** (home page counters) — [Home](https://www.bouncycastlenetwork.co.uk/)
- "Total bookings processed" 4,915,049; "Total value of bookings" 855,612,864 (no currency shown); "Working hours" 417,937.
- Other pages claim "over $1 billion in booking value" ([About, US edition](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)) and "over $77 million of bookings" last year ([More about](https://www.bouncycastlenetwork.co.uk/more-about-the-bouncy-castle-network)).
- The online marketing page claims "over two million online bookings" and "over 3500 hirers" ([Online marketing](https://www.bouncycastlenetwork.co.uk/online-marketing)).
- The more-about page claims "71.37% of all bookings are completed online" ([More about](https://www.bouncycastlenetwork.co.uk/more-about-the-bouncy-castle-network)).

**Tech stack** (from HTTP headers on bouncycastlenetwork.co.uk)
- The server reports "Microsoft-IIS/10.0", ASP.NET MVC 5.2 and .NET Framework 4.8. The join form is a Vue/axios app posting to an MVC `JoinFormController`.
- The about page cites "certified Microsoft Developers" ([About](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)).

### Inferences
- How delivery charges work is still not documented. The checklist rows "Advanced Delivery Options", "Advanced Discounts & Surcharge Settings" and "Royal Mail Postcode Lookups" point to postcode-based delivery areas with surcharges, but no page describes mileage or zone logic.
- Several features are absent from the public pages and are probably weak or missing:
  - deposits and balance collection logic
  - e-signatures
  - PIPA tag tracking (only "testing schedule" is mentioned)
  - staff roles (only "Advanced User Accounts", on Premium)
  - accounting integrations
  - a public API
- The checklist rows are long-standing ("Worldpay / CardSave" and "Google Documents Export" are legacy wording). The newer selling points (route planner, driver app with tracking, customer portal) appear only in prose.

### Gaps
- Stripe, Square, Afterpay and an API are not mentioned on any live BCN page I fetched. Square's App Marketplace listing (from the earlier report) could not be re-checked.
- I could not inspect driver app capabilities, proof of delivery, how many route planner vehicles are included, or the logic of the inventory, bundles and "Velcro units". No help centre or knowledge base is public.
- Statistics and report contents are not described beyond "detailed statistics".

---

## 3. Onboarding, design process and support model

### Takeaway
Sign-up is a self-serve, four-step web form:
1. Details, including whether the applicant is an existing or past customer.
2. Package and template choice: about 65 template themes, which are "not customizable", or a custom design that includes a free logo.
3. Domain status.
4. Direct Debit or GoCardless mandate, then payment of the first month and the design fee.

A design-approval process follows. Changes after approval are charged by the hour (£60 an hour on the price list). Support runs through a ticketing system during business hours, with a 1-business-day acknowledgement and a 3-business-day resolution target. Phone, live chat, a Facebook peer group and a Calendly sales call are also offered.

### Cited Findings
**Join form** — [Join](https://www.bouncycastlenetwork.co.uk/join)
- The form says: "Please fill in as much detail as possible - the more your provide, the happier you will be with the design and the faster the build process will be."
- Template options carry the note "Please note, our template design options are not customizable."
- The custom design option says: "We provide a FREE logo included in the CUSTOMISED DESIGN price."
- Domain options: "Already Registered (I own/control it)", "(3rd Party owns/controls it)", "(I don't know who owns it)" and "Not Registered". The form adds: "Domain Registration may incur additional charges".

**Design process** — [Terms (UK) clause 10.2](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- The terms say: "The Supplier will provide the Customer with initial website designs… there are only limited ways in which Supplier templates may be edited. Once the Customer approves the design… Any requests for changes after approval… shall be subject to additional charges… By approving a website design… no refunds can be made."

**Migration** — [Quick Book](https://www.bouncycastlenetwork.co.uk/packages/quick-book)
- The only stated migration path is Quick Book, which keeps the operator's existing site: "you still use your own website and retain your search engine position". No data import or migration service is described.

**Support hours (UK terms)** — [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- "Normal Business Hours: 10.00am to 6.30pm local UK time, each Business Day."
- Clause 3.3: tickets are "acknowledged within 1 Business Day… with the aim of resolving issues within 3 Business Days". Non-standard requests that need developers are chargeable.
- Clause 4.2: feature or change requests go through the ticketing system.

**Support hours (US terms)** — [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- "05.00am - 4.00pm Eastern Standard Time, and 10.00am – 9.00pm GMT".

**Support by package** — [Web Starter](https://www.bouncycastlenetwork.co.uk/packages/web-starter); [Web Starter Plus](https://www.bouncycastlenetwork.co.uk/packages/web-starter-plus); [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- The "Technical Support" definition varies by package: "email and/or online chat" or "email, online chat and/or telephone support, depending on the Package". On the checklists, Web Starter lacks "Unlimited Phone Support" and Web Starter Plus and above include it.

**Contact (UK edition)** — [Contact](https://www.bouncycastlenetwork.co.uk/contact-the-bouncy-castle-network-booking-software)
- Email: help@bookingonline.co.uk. Phone: UK 01706 249 004 and US +1 786-522-0399.
- Address: "BCN, 3 Castlecroft Court Castlecroft Road, Bury, BL9 0LN". VAT 170 3929 07. Booking Online LTD, company 07729145.

**Contact (US edition)** — [Contact](https://www.bouncycastlenetwork.co.uk/contact-the-bouncy-castle-network-booking-software)
- "Booking Online USA LLC, 4600 140th Avenue North, Suite 180, Clearwater, FL 33762".

**Sales** — [Home](https://www.bouncycastlenetwork.co.uk/); [About](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)
- A Calendly link (calendly.com/bcn-app/bcn-enquiry) is offered "to schedule a call with our Managing Director Eddy Daniels via our Sales Calendar".

**Peer support and guides**
- A "'Insider Tips' Facebook Group" and "Marketing Guides" are on the package checklists ([Mega Pack](https://www.bouncycastlenetwork.co.uk/packages/mega-pack)).
- The online marketing page describes admin-panel sections with SEO, link building and content guides ([Online marketing](https://www.bouncycastlenetwork.co.uk/online-marketing)).
- The starting-out guides page points to outside Facebook groups and recommends a third-party tool, "Event Hawk", via myadacademy.com ([Starting out guides](https://www.bouncycastlenetwork.co.uk/starting-out-guides)).

**Team** — [Our team](https://www.bouncycastlenetwork.co.uk/our-team)
- Named staff: Eddie Daniels (MD), Aftab Ali (Creative & Marketing Director), Fiona Daniels (Office Manager), Farrukh Subhani (Lead Developer), Haseena Ali (Graphic Designer), Eve Gray (Technical Support), Daisi Daniels and Rina Balassone (Customer Support).
- **Dated:** Eve Gray's bio says "2019 has already seen three new starters".

### Inferences
- This is a small, family-run team of roughly 8 named staff. The ticket-based service targets (1 day to acknowledge, 3 days to resolve) are modest compared with marketing lines like "resolved immediately".
- BCN publishes no formal onboarding timeline, such as how many days from sign-up to a live site.

### Gaps
- No public training videos or help centre could be inspected. YouTube is blocked and the only link was the channel URL.
- No go-live timeline is published.
- No data import from other systems is described.

---

## 4. BCN's own terms, privacy, SLA, data ownership and cancellation

### Takeaway
There are two sets of terms, served according to the region:
- **UK:** Booking Online Ltd, under English law.
- **US:** Booking Online USA LLC, under Florida law.

Both editions share the same structure:
- The agreement auto-renews.
- Cancellation needs **at least 30 days' notice on BCN's own cancellation form**. Cancelling the Direct Debit is not notice.
- There is no pro-rata refund.
- BCN owns the website designs and templates. Only bespoke branding (the logo) is assigned to the customer.
- The customer must back up its own content before the end date.
- BCN may delete data after termination, subject to law. The domain can be transferred out.

The terms refer to a "Service Level Agreement" that is not published. They also contain a clause barring customers from making "negative, derogatory or damaging statements" about BCN.

### Cited Findings
All findings in this section come from the [Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions), UK edition unless noted.

**Parties and law**
- UK edition: "terms of service… of Booking Online Ltd (UK Company number 07729145) with registered office at Unit 3 Castlecroft Court, Castlecroft Road, Bury, BL9 0LN". It is governed by "the law of England and Wales", with English courts having exclusive jurisdiction (clauses 28 and 29).
- US edition: "Booking Online USA LLC… Clearwater, FL". It is governed by "the internal laws of the State of Florida", with Florida state or US federal courts.
- The US terms' privacy policy definition is blank: "Privacy Policy: means the privacy policy of the Supplier, which is available at:".

**Term and renewal**
- Clause 2.1: the agreement continues for the Initial Term and then "shall automatically renew for successive periods equal to the Initial Term". The supplier can end it with 30 days' notice.

**Cancellation (clause 16.2)**
- (a) "At least 30 days' notice is required… For Services on a rolling monthly subscription, cancellation takes effect at the end of the monthly billing period in which the notice period expires."
- (b) The form is requested by email, ticket or post, and BCN sends it "within one Business Day". "A request for the form or a separate communication stating an intention to cancel does not by itself start the notice period."
- (d) The form "records the Customer's instructions for the retention, transfer, or disposal of affected Website(s), Customer Content, Customer Data, domain names, email accounts".
- (g) Cancelling the Direct Debit or ACH authorisation "does not by itself constitute notice".
- 16.7: "No pro-rata credit or refund is due."

**After termination**
- 16.4(c): BCN "may delete or otherwise dispose of Customer Content and Customer Data… shall return, make available for export, or delete Customer Data as required by applicable law or any applicable data processing agreement".
- 16.4(d): BCN will turn off the website and email and set domains to "not renew". Customer domains "may be transferred on request".
- 16.5: "The Customer is responsible for backing up its Customer Content, including emails, before the applicable end date."

**Intellectual property**
- 10.1: "All rights in or relating to the design and layout of Websites, including… Website templates, shall belong to the Supplier… Websites must not be replicated or revised without the Supplier's prior consent."
- 9.2: rights in "Bespoke Branding" are assigned to the customer.
- 9.4: "the 'Member of Booking Online' logo or the 'Booking Online' logo will be featured on the Website". BCN may use the customer's site for marketing.
- 8.3: a broad licence to Customer Data, plus a perpetual licence to User Contributions and Aggregated Statistics.
- 7.5(c)–(d): customers may not "create a product which is visually or functionally similar to the Platform" or access the platform "to build a product or service which competes".

**Non-disparagement**
- 7.3(b): the customer must "not now or in future… make any negative, derogatory or damaging statements or comments… about the Supplier". A breach is an "irremediable material breach" that allows immediate suspension or termination, and the clause survives termination (7.4).

**Availability and SLA**
- 3.2: "commercially reasonable endeavours to provide the Subscription Services on a 24/7 basis", except maintenance.
- 15.4 refers to downtime being "exempt from measurement under the Service Level Agreement", but no SLA with uptime figures or credits is published. 15.4 also says suspension gives no right to "setoff, discount, refund or other credit".

**Suspension for non-payment**
- 15.2: BCN can suspend the website, booking system and satellite sites after written or email notice of the overdue amount.

**Liability and data loss**
- 14.4: excludes liability for loss of profits, business or data.
- 8.4: liability for data loss is limited to "failure to comply with any contractual commitments regarding data backup, if any".
- Clause 14 (US version) caps liability at fees paid or payable in the applicable period.

**Changes and downgrades**
- 4.1: BCN may change services "without the need for notification" if there is no material adverse effect.
- 4.2: downgrades carry an administration charge, which the price list sets at £60.

**Data transfer**
- US version, 11.5: the customer consents to transfer of Customer Data "outside the US".

**Privacy policy**
- The footer links to data-protection.bookingonline.co.uk, which this session could not reach (blocked).

### Inferences
- For a competitor, the points to contrast are:
  - BCN owns the site design.
  - Cancellation is form-gated, with 30 days' notice and no pro-rata refund.
  - Data export is promised only "as required by applicable law".
  - There is a non-disparagement clause.
  - No uptime SLA is published.
- "No contracts" in the marketing means a rolling monthly term with 30 days' notice, not instant cancellation.
- Data export features (Excel and Google Docs exports) exist in the product, but the contract does not guarantee a full export at exit.

### Gaps
- I could not read the privacy policy or data protection page (host blocked).
- The SLA document, the Initial Term length and the Order form were not found.
- Neither edition of the terms shows a version date or "last updated" date. Their fuller cancellation wording (16.2 to 16.9) reads as recently revised, but that is unconfirmed.

---

## 5. Directory (BouncyCastleHire.co.uk), news and changelog, and dated content

### Takeaway
The consumer directory is live at pay.bookingonline.co.uk, branded "BouncyCastleHire.co.uk". Only Mega Pack and higher customers are listed. It searches live availability by postcode and date and charges no commission. **BCN publishes no news, blog or changelog on its reachable sites.** Many pages carry stale facts, so "recent additions" cannot be dated from BCN's own pages.

### Cited Findings
**Directory home** — [Directory home](https://pay.bookingonline.co.uk/)
- It is titled "The National directory of professional bouncy castle hire companies" and has a search by postcode, event date and age range.
- It claims a "database of over 2,000 hirers" and "70,000 inflatables".
- Users can filter by "up-to-date safety test", reviews and distance.
- "Best of all, there is no commission". The directory "only contains active, verified businesses that offer online booking and live availability checkers".

**Directory about page** — [Directory about](https://pay.bookingonline.co.uk/about)
- "In 2018, we created… a one-stop online booking facility". BCN has operated "as an independent business since 2009".
- "If you would like your company to appear on these search results, simply take out a Mega Pack package".
- It also says BCN hosts systems "for hundreds of hirers", which contradicts the home page's "over 2,000".

**Directory register page** — [Directory register](https://pay.bookingonline.co.uk/register)
- "Only users of the Bouncy Castle Network can be listing on this directory". This is consistent with "Directory Listing" and "Upgraded Directory Listing" on the package checklists ([Mega Pack](https://www.bouncycastlenetwork.co.uk/packages/mega-pack)).
- **Dated:** it gives an old address ("The Sharp Project, Thorp Road, Manchester, M40 5BJ") and a "Google Plus" link.
- www.bouncycastlehire.co.uk serves identical content.

**News and changelog**
- /news, /blog and /in-the-news return 404 on bouncycastlenetwork.co.uk. A web search for 2026 BCN feature news returned only unrelated results for the Bouncy Castle cryptography library.
- The sites only claim updates in general terms: "We've rolled out countless updates free of charge" ([About (UK)](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)).

**Dated or inconsistent founding and age claims on live pages**
- "Since our founding in 2006" ([About (UK)](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)).
- "Since 2008" ([More about](https://www.bouncycastlenetwork.co.uk/more-about-the-bouncy-castle-network)).
- "refined over 11 years" ([Mega Pack](https://www.bouncycastlenetwork.co.uk/packages/mega-pack)).
- "15 years of customer feedback, across 17 counties [sic]" ([US Premium page](https://www.bouncycastlenetwork.co.uk/packages/premium-pack)).

**Origin story differs by edition** — [About](https://www.bouncycastlenetwork.co.uk/about-the-bouncy-castle-network)
- The UK edition credits the web design studio "Sizzle" and the founders' business "Bouncy Castle Hire Manchester".
- The US edition credits Aftab Ali as co-developer.

**Other stale details**
- The packages overview page gives a different phone number (0161 821 1066) and has a package-finder widget that shows "$" ([Packages](https://www.bouncycastlenetwork.co.uk/bouncy-castle-web-design-packages)).
- Customer counts vary from page to page: "over 2,000 websites", "over 2500 hirers", "over 3000 users" and "over 3500 hirers".

### Inferences
- The newest functional additions visible in pricing are the **route planner vehicle add-ons** and **animated video banners**, which suggests route planning and tracking is the most recent paid module. This is inferred from pricing alone; there is no dated source.
- The directory works as a lead source tied to Mega Pack, and it is a lock-in and upsell mechanism.

### Gaps
- I found no dated changelog or release notes. Announcement channels (Facebook, YouTube, bcnpromo.co.uk, bcnwebsites.co.uk "in the news") are blocked here.
- The directory's search results and how operators appear in them were not tested beyond the landing pages.
