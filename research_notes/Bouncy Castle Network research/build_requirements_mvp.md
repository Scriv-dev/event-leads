# Building an original UK booking and website platform for inflatable / party hire businesses: legal, safety, payments, technical requirements and MVP

> Method note (Dec 2026): direct page fetches were blocked in this research session (hse.gov.uk, pipa.org.uk, legislation.gov.uk and docs.stripe.com would not resolve). All findings below come from web-search result summaries of the cited pages. They have not been read in full, so check exact wording against the primary page before relying on it in T&Cs or product copy.

## 1. UK legal and compliance (GDPR/PECR, consumer contracts, T&C norms, VAT)

### Takeaway
Bookings for a fixed party date are very likely exempt from the 14-day cooling-off right, under the "leisure activities on a specific date" exception. The Consumer Rights Act 2015 unfair-terms rules still limit what deposits and cancellation fees operators can keep. Marketing emails and texts need consent or the PECR "soft opt-in". PECR fines rose sharply under the Data (Use and Access) Act 2025. VAT registration is mandatory above £90,000 taxable turnover, so the platform must support both VAT-registered and unregistered tenants.

### Cited Findings
**Consumer contracts / cancellation rights**
- Regulation 28 of the Consumer Contracts (Information, Cancellation and Additional Charges) Regulations 2013 excludes from the right to cancel "the supply of accommodation…, transport of goods, vehicle rental services, catering or services related to leisure activities, if the contract provides for a specific date or period of performance" (reg 28(1)(h)). — [legislation.gov.uk reg 28](https://legislation.gov.uk/uksi/2013/3134/regulation/28)
- Otherwise, Part 3 (the right to cancel) applies to distance and off-premises contracts between traders and consumers. The 2013 Regulations replaced the 2000 Distance Selling Regulations, which had a similar leisure-services carve-out, for contracts made on or after 13 June 2014. — [legislation.gov.uk Part 3](https://www.legislation.gov.uk/uksi/2013/3134/part/3); [2000 Regs](https://www.legislation.gov.uk/uksi/2000/2334)
- Caveat: no recent amendment to reg 28 came up, but legislation.gov.uk shows differing "up to date" dates, so check the current revised version. Also, the Digital Markets, Competition and Consumers Act 2024 subscription-contract rules were not researched here.

**Unfair terms, deposits and cancellation charges (CMA / CRA 2015)**
- The CMA's view is that non-refundable deposits should be a small percentage of the total price and act as a reservation fee. Cancellation charges should reflect the business's net costs or net loss of profit caused directly by the cancellation. Sliding scales are less likely to be fair if they let the business recover more than its likely losses. — [CMA UCT deposits guidance (PDF)](https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/820541/UCT_04_Deposits.pdf); [gov.uk unfair terms full guide](https://gov.uk/guidance/unfair-terms-explained-for-businesses-full-guide)
- Unfair terms are not legally binding even when signed. Making substantial advance payments non-refundable regardless of the customer's reason for cancelling is flagged as likely unfair. — [gov.uk unfair terms full guide](https://gov.uk/guidance/unfair-terms-explained-for-businesses-full-guide)
- Which? advises consumers that a business cannot keep any amount it can save by re-letting or cancelling other suppliers. — [Which?](https://www.which.co.uk/consumer-rights/advice/can-i-claim-back-a-non-refundable-deposit)
- One search result pointed to a CMA consultation on revised unfair-terms guidance. Whether the guidance has since been updated is unconfirmed. — [gov.uk asset](https://assets.publishing.service.gov.uk/media/6a5e203dc7c34404041b4609/Individual_1.pdf)

**Industry T&C norms (examples from UK hire firms; these are not legal benchmarks)**
- Deposits: often described as "non-refundable" and "valid for 12 months". Examples include a £50 deposit for castles and £35 for soft play, with half refunded if the firm cancels for weather or safety. — [Wallington Bouncy Castles T&Cs](https://wallington-bouncy-castles.web1.bookingonline.co.uk/pages/terms-and-conditions); [Jotform hire T&Cs example](https://form.jotform.com/91078729822365)
- Customer cancellation: tiered fees are common, e.g. 50% for 8–14 days' notice and 100% for 7 days or less. Another firm refunds the deposit less expenses if the customer cancels 14+ days out. — [4FUN Group T&Cs](https://4fun-group-oxford.web1.bookingonline.co.uk/pages/terms-and-conditions); [Bounce-4-Fun T&Cs](https://bounce-4-fun.web1.bookingonline.co.uk/pages/tcs)
- Weather: cancellation for weather is commonly "at the sole discretion" of the operator. Remedies vary: a credit note valid for 12 months, a full refund less the deposit if the unit was never unrolled, or standard cancellation charges if the hirer cancels because of the forecast. — [Wallington T&Cs](https://wallington-bouncy-castles.web1.bookingonline.co.uk/pages/terms-and-conditions); [Bouncetime (BCN-hosted) T&Cs](https://bouncetime.bouncycastlenetwork.co.uk/pages/terms-and-conditions)
- Damage/cleaning: the hirer is responsible for supervision and care of the equipment. Some firms say signing the T&Cs authorises them to take cleaning, drying or damage fees directly from the customer's card. — [BB Castle Hire T&Cs](https://www.bbcastlehire.co.uk/pages/tctest); [Bounce Hire Ltd T&Cs](https://s-penney.squarespace.com/terms-and-conditions)
- Site limits: some firms will not set up on hard standing or artificial grass. Many try to exclude liability for injury during the hire. — [search summary of hire T&Cs](https://party-pronto-ltd.web1.bookingonline.co.uk/pages/faq)
- Note that several of these example sites run on bookingonline.co.uk or bouncycastlenetwork.co.uk subdomains, i.e. BCN-style hosted platforms. — URLs above

**GDPR / PECR**
- PECR: direct marketing by email or SMS to individuals needs consent, or must meet all the soft opt-in conditions. Those are: details collected during a sale or negotiation for a sale, marketing only of similar products or services, and a clear opt-out offered at collection and in every message. There is no such thing as a soft opt-in compliant third-party list. Sole traders and some partnerships count as individuals. — [ICO: comply with PECR email rules](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/how-do-we-comply-with-the-pecr-electronic-mail-marketing-rules/)
- In the Papa John's enforcement case, the soft opt-in could not be used for phone customers who were not offered an opt-out when their details were collected. The ICO recommends keeping a suppression list. — [ICO guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/what-else-do-we-need-to-consider/)
- Data (Use and Access) Act 2025: Royal Assent 19 June 2025, commenced in phases. A major tranche commenced 5 Feb 2026. Cookies used solely for statistical (analytics) purposes no longer need consent, subject to conditions. The maximum PECR fine rose from £500,000 to £17.5m or 4% of worldwide turnover, whichever is higher. — [Clifford Chance (Feb 2026)](https://www.cliffordchance.com/insights/resources/blogs/talking-tech/en/articles/2026/02/key-aspects-of-the-data--use-and-access--act-take-effect.html); [Addleshaw Goddard](https://www.addleshawgoddard.com/en/insights/insights-briefings/2025/data-protection/data-use-and-access-act-2025-top-7-changes/); [ICO DUAA commencement](https://cy.ico.org.uk/about-the-ico/what-we-do/legislation-we-cover/data-use-and-access-act-2025/how-we-will-regulate-as-the-data-use-and-access-act-commences)
- The ICO updated its email marketing guidance on 28 April 2026 to add the new charitable-purposes soft opt-in (PECR reg 22(3A)). This is not relevant to commercial hire firms, but it shows the guidance is current. — [ICO email marketing guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/)

**VAT**
- A UK business must register for VAT if taxable turnover over the last 12 months exceeds £90,000, or is expected to exceed £90,000 in the next 30 days. Voluntary registration is possible. — [gov.uk Register for VAT](https://www.gov.uk/register-for-vat)

### Inferences
- Platform roles: in a multi-tenant SaaS, each hire company is the controller of its customers' data and the platform is a processor. The platform therefore needs a processor agreement (UK GDPR Art. 28-style DPA) in its tenant terms, a sub-processor list (hosting, Stripe, email/SMS providers), and tooling for subject-access and erasure requests.
- Checkout UX: offer an unticked marketing opt-in plus soft opt-in wording with an opt-out at the point of booking. Record consent source and timestamp. Keep a per-tenant suppression list. Booking reminders and confirmations are service messages, not marketing, so keep them in a separate message category.
- Cookies: the DUAA analytics exemption means first-party analytics may not need a banner. Advertising pixels (Meta, Google Ads) still need consent.
- T&C templates: ship editable default T&Cs aligned with CMA guidance (modest deposit, fees tied to actual loss, a fair weather policy). Don't ship "non-refundable regardless" wording, and make clear that tenants are responsible for their own legal review.
- VAT: per-tenant settings are needed for VAT registered yes/no, VAT number, prices entered inclusive or exclusive of VAT, VAT shown on invoices, and VAT on delivery charges and deposits. Many small hire firms will be under the threshold.

### Gaps
- The full text of reg 28 and any post-2024 amendments could not be fetched. The DMCC Act 2024 implications (e.g. drip pricing of mandatory delivery fees in the headline price) were not researched. This is worth checking because delivery charges are often added at checkout.
- No HMRC place-of-supply or VAT-treatment guidance specific to hiring goods with delivery and set-up, or to deposits versus advance payments, was found.
- No ICO guidance specific to booking SaaS (controller/processor roles for multi-tenant platforms) was found in this session.

## 2. Safety (PIPA, BS EN 14960, RPII/ADIPS, HSE) and what hire sites show or collect

### Takeaway
HSE best practice is that every play inflatable has a numbered PIPA tag or an ADIPS Declaration of Compliance showing conformity to BS EN 14960, plus an annual inspection by a competent person. Operational controls cover wind limits, anchoring, supervision and user limits. A booking platform should track tag numbers and expiry per item, show safety information, and collect site details (surface, space, power, indoor/outdoor).

### Cited Findings
- HSE: if you buy or hire an inflatable, check it has either a numbered PIPA tag or an ADIPS declaration of compliance (DoC). — [HSE bouncy castles safety advice](https://www.hse.gov.uk/entertainment/bouncy-castles-safety-advice.htm); [Southend Council](https://www.southend.gov.uk/inflatables)
- Most play inflatables have either a numbered PIPA tag or an ADIPS DoC showing compliance with BS EN 14960. PIPA tag numbers can be checked on the PIPA website. — [Southend Council](https://www.southend.gov.uk/inflatables); [HSE inflatables guidance](https://hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- An in-service inspection by a competent person should happen at intervals of no more than 12 months. — [HSE inflatables guidance](https://hse.gov.uk/entertainment/fairgrounds/inflatables.htm). One council FAQ calls annual inspection a "legal requirement". Other sources frame it as HSE-recognised best practice. — [East Ayrshire FAQ (PDF)](https://www.east-ayrshire.gov.uk/Resources/PDF/E/Events-Safe-Use-of-Inflatables-FAQs.pdf)
- Standard: BS EN 14960:2013 has been superseded by the BS EN 14960:2019 series. The PIPA scheme currently covers equipment within the scope of BS EN 14960-1:2019. — [BSI Knowledge](https://knowledge.bsigroup.com/products/inflatable-play-equipment-safety-requirements-and-test-methods-2); search summary of HSE/PIPA sources
- PIPA vs RPII vs ADIPS: a PIPA inspection can only be done by an RPII-registered inspector, and PIPA is essentially a database of tested equipment. ADIPS is a separate scheme covering a wider range of inflatables and fairground rides, with registrations checkable at adipsonline.co.uk. Only PIPA and ADIPS inspectors are described as HSE-recognised. — [East Ayrshire FAQ](https://www.east-ayrshire.gov.uk/Resources/PDF/E/Events-Safe-Use-of-Inflatables-FAQs.pdf); [Southend Council](https://www.southend.gov.uk/inflatables); [Bute Park controller guide](https://bute-park.com/wp-content/uploads/Guide-for-Controllers-Safe-Use-of-Inflatables.pdf)
- HSE guidance is split by role: inspection body, controller (owner or hirer) and operator responsibilities, plus essential documentation. — [HSE essential documentation](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/essential-documentation.htm); [HSE controller](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/controller-responsibilities.htm); [HSE operator](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/operators-responsibilities.htm)
- Wind: monitor with a suitable anemometer, since smartphone weather apps are not suitable. Do not use when wind or gusts exceed the manufacturer's maximum, which should be marked on the device and in the manual. A commonly cited ceiling is Beaufort Force 5 (about 19–24 mph), but the manufacturer's figure takes precedence. Without an anemometer, do not use outdoors. — [HSE operator responsibilities](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/operators-responsibilities.htm); [Merton enforcement note](https://www.merton.gov.uk:443/system/files/Guidance%20Note%20-%20Enforcement%20expectations%20for%20inflatables.pdf)
- Supervision: constant supervision by at least one suitably trained person, with staff more likely needed at each device when there are several. — [HSE operator responsibilities](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/operators-responsibilities.htm); [West Norfolk guidance](https://www.west-norfolk.gov.uk/download/downloads/id/7551/health_and_safety_guidance_for_play_inflatables.pdf)
- Anchoring: if stakes can't be used, use ballast of at least 163 kg per anchor point with suitable fixings. Check anchor points regularly. — [Hastings IS.04 Securing inflatables on hard standing](https://www.hastings.gov.uk/content/inflatables/IS.04_Securing_Inflatables_on_Hard_Standing.pdf); [HSE bouncy castles advice](https://www.hse.gov.uk/entertainment/bouncy-castles-safety-advice.htm)
- Hirers should ask to see the operator's public liability insurance certificate and evidence of inspection. User limits (max users by height) and rules (no climbing walls) are standard safety-sheet content. A method statement/risk assessment sets out the controls. — [Merthyr Tydfil hiring guide](https://www.merthyr.gov.uk/resident/leisure-parks-culture/hiring-a-bouncy-castleinflatables?lang=en-GB); [HSE advice](https://www.hse.gov.uk/entertainment/bouncy-castles-safety-advice.htm)

### Inferences
- Per-item data model: PIPA tag number (with a link to the PIPA lookup), or ADIPS DoC reference; last inspection date and expiry with reminders before expiry, blocking bookings past expiry or warning the operator; manufacturer max wind speed; max users and user height ranges; footprint (L×W×H) plus required clearance; blower count and power need (e.g. 13A sockets or generator); indoor/outdoor suitability; permitted surfaces (grass, hard standing with ballast, indoor mats).
- Booking form site-check questions: surface type, available space (with an access-width check for gates and passages), stairs/steps to carry over, power within reach (extension leads), indoor ceiling height, whether an adult supervisor is present, and any venue requirements (many venues and councils ask for PLI and risk assessment documents).
- Documents: auto-attach a safety/operating sheet per item to the confirmation, public liability insurance certificate (tenant upload), PIPA certificate, and a generic risk assessment template the tenant can edit. A digital delivery handover/sign-off (checklist plus signature plus photo) is a strong feature for driver apps.
- Weather: an optional forecast check (wind gust) shown on the operator dashboard the day before. Final judgment stays with the operator's anemometer on site.

### Gaps
- The PIPA site was not reachable, so the PIPA tag-lookup mechanism (whether there is an API or only a web form), tag colours and costs were not confirmed.
- No HSE-specific supervision ratios were found.

## 3. Payments (Stripe Checkout, deposits, saved cards, refunds, Connect, UK fees, SCA)

### Takeaway
Deposit-then-balance is achievable with Stripe by charging the deposit on-session and saving the card for later off-session use (`setup_future_usage: off_session` or a SetupIntent with customer mandate wording). The balance is then charged off-session as a merchant-initiated transaction. Issuers can still demand authentication, so a "pay balance" link fallback is needed. For multi-tenant SaaS, use Stripe Connect with direct charges on each tenant's connected account, taking an optional application fee.

### Cited Findings
- To use merchant-initiated transactions, the card must be authenticated when saved and the customer must agree via a mandate to future charges. Pass `off_session: true` when confirming the later PaymentIntent. — [Stripe SCA exemptions](https://docs.stripe.com/payments/3d-secure/strong-customer-authentication-exemptions); [Stripe on/off session support](https://support.stripe.com/questions/what-is-the-difference-between-on-session-and-off-session-and-why-is-it-important)
- If the card was saved via SetupIntent, or via a PaymentIntent with `setup_future_usage=off_session`, later charges automatically request an MIT exemption. The issuer decides whether to grant it. If it is refused, the customer must be brought back on-session to authenticate. — [Stripe SCA exemptions](https://docs.stripe.com/payments/3d-secure/strong-customer-authentication-exemptions); [Stripe SCA payment flows guide](https://stripe.com/guides/sca-payment-flows)
- UK standard cards: 1.5% + 20p. Premium UK card pricing is reported inconsistently across Stripe pages (1.9% + 20p per a 2023 Stripe support note; another Stripe page shows a different figure), so check the live pricing page. — [Stripe GB pricing](https://stripe.com/gb/payments/pricing); [Stripe UK pricing update](https://support.stripe.com/questions/pricing-updates-for-businesses-in-the-united-kingdom)
- Connect: application fees are capped at the captured charge amount, and Stripe charges no extra fee on the application fee itself. Platform pricing tools don't apply to direct charges unless the platform is on IC+ pricing. Fees set explicitly on a PaymentIntent override the pricing tool. — [Stripe platform pricing tools](https://docs.stripe.com/connect/platform-pricing-tools); [Stripe direct charges](https://docs.stripe.com/connect/direct-charges?lang=php); [Stripe SaaS app fees](https://edge-docs.stripe.com/connect/saas/tasks/app-fees)
- Stripe's pricing policy was last modified 20 July 2026. Under IC+, network costs are passed through plus a Stripe markup. — [Stripe pricing policy](https://stripe.com/en-gi/legal/pricing-policy)
- No authoritative current UK Connect per-account fee was found. Search results showed inconsistent Connect pricing across locales. — [Stripe Connect pricing](https://stripe.com/ee/connect/pricing)

### Inferences
- Recommended flow: (1) Stripe Checkout or Payment Element, charging the deposit, or the full amount if the event is within N days, with `setup_future_usage=off_session` and mandate text ("We will charge the remaining balance of £X on [date]"). (2) A scheduled job charges the balance off-session N days before the event. (3) On `authentication_required` or another decline, email/SMS a hosted "pay your balance" link and flag the booking on the dashboard. (4) Optionally offer "pay in full now".
- Damage/cleaning charges to a saved card are possible technically (as MITs) but are contentious. They depend on clear T&C disclosure and are chargeback-prone. Treat as a phase-2 option with an itemised invoice and photo evidence.
- Refunds: Stripe refunds against the original PaymentIntent (partial or full), with weather credit notes stored as account credit in the platform's own ledger rather than in Stripe.
- Connect architecture: each hire company is a connected account (Standard-style or Express-style onboarding, so Stripe handles KYC). Use direct charges so the tenant is merchant of record, its name appears on statements, and it owns disputes and refunds. The platform takes an `application_fee_amount` and/or charges a separate SaaS subscription via Stripe Billing on the platform account. Cash and bank-transfer payment recording is also needed, as many party hire bookings are paid on delivery.
- Avoid holding a long card authorisation for the balance. Card authorisations expire within days, and events are often booked weeks ahead, so save the card and charge it later instead.

### Gaps
- The Stripe docs could not be fetched to confirm the current Connect UK fee schedule, the controller-properties naming for account types, or the exact `authentication_required` error-handling docs.
- Alternatives (GoCardless, Pay by Bank / open banking, PayPal) were not researched.

## 4. Core technical problems (availability, bundles, delivery zones, run sheets, reminders, multi-tenancy, SEO)

### Takeaway
The hard core is an inventory-based availability engine that prevents double bookings at database level, e.g. PostgreSQL exclusion constraints on per-unit time ranges. Around it sit postcode-based delivery pricing (postcodes.io for free geocoding), driver run sheets, transactional reminders, and multi-tenant hosting with custom domains and automatic SSL (Vercel or Cloudflare for SaaS). Each tenant also needs locally SEO-optimised pages.

### Cited Findings
**Availability / double booking**
- PostgreSQL exclusion constraints with `btree_gist` can combine equality on a resource ID (`=`) with range overlap (`&&`) on a `tstzrange`. Concurrent inserts of overlapping bookings for the same unit then fail at the database. — [Vincent Schmalbach](https://www.vincentschmalbach.com/prevent-overlapping-reservations-with-postgresql-exclusion-constraints/); [DEV: preventing double bookings](https://dev.to/ripazocom/preventing-double-bookings-with-postgresql-exclusion-constraints-5efn)
- Use half-open `[)` ranges so back-to-back bookings don't conflict. A partial constraint `WHERE (NOT cancelled)` ignores cancelled rows. Exclusion constraints can't be used as `ON CONFLICT DO UPDATE` arbiters. — [DEV](https://dev.to/ripazocom/preventing-double-bookings-with-postgresql-exclusion-constraints-5efn); [Django Postgres constraints docs](https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/constraints); [Supabase range columns](https://supabase.com/blog/range-columns.md)

**Postcodes / delivery**
- postcodes.io bulk lookup accepts up to 100 postcodes per POST and returns null for postcodes not found. Bulk reverse geocoding accepts up to 100 lon/lat points, with a default radius of 100 m (up to 2,000 m, or about 20 km with wide search). — [postcodes.io bulk](https://api.postcodes.io/docs/postcode/bulk); [postcodes.io bulk reverse geocode](https://api.postcodes.io/docs/postcode/bulk-reverse-geocode)
- Outward-code (e.g. "SW1A") centroid lookup and outcode reverse-geocoding are available, as documented by the PostcodesioR wrapper. — [PostcodesioR docs](https://packages.ropensci.org/PostcodesioR/PostcodesioR.pdf)
- No published postcodes.io rate limit was found. Ideal Postcodes is a paid alternative offering address lookup (PAF). — [Ideal Postcodes API reference](https://docs.ideal-postcodes.co.uk/docs/api/api-reference)

**Multi-tenant hosting / custom domains**
- Vercel for Platforms supports wildcard tenant subdomains plus custom domains with automatic SSL issue and renewal. Domains are added via the REST API or SDK, and the tenant sets a CNAME/nameservers and verifies with TXT where needed. Custom domains are subject to plan limits. — [Vercel multi-tenant concepts](https://vercel.com/platforms/docs/multi-tenant-platforms/concepts); [Vercel multi-tenant docs](https://vercel.com/docs/multi-tenant)
- Cloudflare for SaaS (SSL for SaaS) automatically provisions and renews certificates for each custom hostname, added via dashboard or API. Workers for Platforms dispatch namespaces route requests to tenants by hostname. — [Cloudflare SSL for SaaS](https://developers.cloudflare.com/ssl/ssl-for-saas/); [Cloudflare SaaS custom domains](https://developers.cloudflare.com/use-cases/saas/custom-domains)

**Competitor baseline (Bouncy Castle Network)**
- BCN has operated since 2003 and targets UK, Ireland and Europe party hire firms with a website plus booking software. Listed features: online booking, scheduling, inventory, inspection management, invoicing, reporting, custom forms, customer database, and an API. Reported pricing is inconsistent across aggregators: from £24.99/month (Software Advice/GetApp) and "Premium Pack" $99/month (G2). Reviews are about 5.0 on Capterra, with notes that it can be limiting for larger firms and that invoicing could be better. — [Capterra](https://www.capterra.com/p/181758/Bouncy-Castle-Network/); [Software Advice](https://www.softwareadvice.com/rental/bouncy-castle-network-profile/); [G2](https://www.g2.com/products/bouncy-castle-network/reviews)

### Inferences
- Availability model: `items` (product types) → `units` (physical inflatables with tag numbers) → `booking_lines` reserving a unit over a `tstzrange` that includes setup, takedown and drying/cleaning buffers. Add an exclusion constraint on `(unit_id WITH =, period WITH &&) WHERE status <> 'cancelled'`. Show availability by date (most hires are day hires), computing "any unit of type X free". During checkout, hold units with a short-lived "pending" reservation (e.g. 15 minutes) so two customers can't pay for the last unit.
- Bundles/packages: model as a parent product whose lines reserve each component unit. A bundle is available only if all components are. Optional add-ons (generator, indoor mats, ballast, popcorn machine) are separate inventory, some of it count-based (e.g. 10 tables) rather than unit-based.
- Delivery pricing: per-tenant base postcode. Options are (a) outward-code zone tables (simplest, very common), (b) radius bands by straight-line distance from postcodes.io lat/lon, or (c) road distance via a routing API in phase 2. Include a max delivery distance and "call us" fallback, and support minimum order value per zone.
- Run sheets: per-day list of drops and collections with addresses, times, items, site notes, contact phone, balance outstanding and safety checklist. Phase 1: printable/mobile run sheet ordered manually or by a simple nearest-neighbour ordering. Phase 2: optimised routing via a vehicle routing API (e.g. Google Route Optimization, Mapbox, OSRM/OpenRouteService; not researched here), plus a driver app with proof of delivery.
- Reminders: transactional email (Postmark, Resend or SES) and SMS (e.g. Twilio, or UK providers such as Textlocal/Firetext; not researched). Triggers: booking confirmation, balance due, day-before "prepare your site", weather notices, post-event review request (review request may count as marketing; treat conservatively under PECR).
- SEO: server-rendered tenant sites with a page per product and per service area ("bouncy castle hire in [town]"), avoiding thin duplicate pages. Add LocalBusiness / Product JSON-LD, per-tenant sitemap and robots.txt, canonical URLs on custom domains (not the platform subdomain), fast Core Web Vitals, and Google Business Profile and review prompts. Schema details were not separately sourced.

### Gaps
- No postcodes.io rate limit or SLA was found. A high-volume SaaS should self-host postcodes.io (it is open source; not verified in this session) or use a paid API.
- SMS pricing and UK sender-ID rules, route-optimisation API pricing, and Google local SEO guidance were not researched in this session.
- The Vercel custom-domain limit per plan was not confirmed.

## 5. Recommended MVP, phase-2 roadmap and modern stack

### Takeaway
An MVP that competes with BCN needs: a tenant website builder with SEO-friendly templates, an inventory and availability engine with DB-level double-booking protection, a checkout with deposit and saved-card balance via Stripe Connect, postcode-based delivery charges, a safety/tag register, an admin calendar with run sheets, and transactional email. Route optimisation, driver apps, SMS, quotes, damage charging and accounting integrations follow in phase 2.

### Cited Findings
- BCN's feature set (website plus booking, inventory, inspection management, invoicing, reporting, forms, CRM, API) sets the baseline buyers expect. Reviews point to invoicing and scale limits as weaknesses an entrant could target. — [Capterra](https://www.capterra.com/p/181758/Bouncy-Castle-Network/); [GetApp](https://www.getapp.com/rental-software/a/bouncy-castle-network)
- The stack primitives referenced above (Postgres exclusion constraints, Stripe Connect direct charges with off-session MIT, Vercel/Cloudflare custom domains, postcodes.io) are documented. — sources in sections 3–4

### Inferences
**MVP (launch, roughly 3–4 months for a small team; this is an estimate, not sourced)**
1. Tenant onboarding: sign-up, Stripe Connect onboarding, business details, VAT settings, base postcode, T&C/privacy templates.
2. Website: themeable templates, pages for home, category, product (photos, dimensions, age/user limits, power, indoor/outdoor, safety info, PIPA tag), service-area pages, FAQ, contact. Custom domain plus SSL, and an SEO basics pack (meta, JSON-LD, sitemap).
3. Catalogue and inventory: products, units, bundles, add-ons, price rules (weekday/weekend, overnight, multi-day).
4. Availability and booking: date-first search, live availability, pending holds, DB exclusion constraints, manual bookings and blackout dates from admin.
5. Checkout: postcode lookup and delivery charge (zones/radius), site-suitability questions, T&Cs acceptance (timestamped), marketing opt-in, Stripe deposit or full payment with saved card.
6. Payments ops: automatic balance charge with failure fallback link, refunds and credit notes, cash/bank transfer recording, invoices and receipts with VAT.
7. Admin: calendar, bookings list, customer CRM, daily run sheet (print/mobile), safety register with inspection expiry alerts.
8. Notifications: transactional emails (confirmation, balance, day-before reminder, cancellation).
9. Compliance plumbing: DPA in tenant terms, data export and erasure, audit log, consent records, suppression list, cookie handling.

**Phase 2**
- Driver mobile view/PWA: proof of delivery, photos, digital safety handover signature, on-site anemometer reading log.
- Route optimisation and road-distance delivery pricing; multi-vehicle and driver assignment.
- SMS reminders; two-way messaging.
- Quotes and enquiries for corporate/school events, PO/invoice terms, B2B accounts.
- Damage/cleaning charges with evidence; security deposits.
- Accounting integrations (Xero, QuickBooks); Google Calendar sync.
- Marketing: compliant email campaigns, review requests, discount codes, abandoned-booking recovery (consent permitting).
- Reporting: utilisation per unit, revenue, deposits held, VAT reports.
- Weather risk alerts (wind gust forecasts) and weather-credit workflow.
- Multi-depot, staff roles, public API and webhooks; possibly a cross-tenant marketplace/directory.

**Suggested stack**
- Next.js (App Router, SSR/ISR for SEO) and TypeScript, hosted on Vercel for Platforms (or Cloudflare for SaaS if more control over custom-hostname routing is wanted).
- PostgreSQL (e.g. Supabase or Neon) with `btree_gist` exclusion constraints, row-level security or a `tenant_id` on every table, and Prisma or Drizzle ORM. Postgres range columns are supported in Supabase.
- Stripe: Connect (direct charges, application fee), Payment Element/Checkout, Billing for SaaS subscriptions, webhooks as the source of truth for payment state.
- Background jobs/scheduling (balance charges, reminders): Inngest, Trigger.dev or a Postgres-based queue.
- Email: Postmark/Resend with per-tenant sender domains (SPF/DKIM). SMS: Twilio or a UK SMS provider.
- Geocoding: postcodes.io (self-hosted for scale), with Ideal Postcodes optional for full address lookup.
- Storage: S3/R2 for images and documents (PIPA certs, PLI, risk assessments).
- Observability: Sentry; uptime monitoring.

### Gaps
- No market-sizing data or other UK competitors (e.g. Inflatable Office, Booqable, EventHire-type tools) were researched in this session.
- Effort estimates and the stack choice are the researcher's judgment, not sourced.
