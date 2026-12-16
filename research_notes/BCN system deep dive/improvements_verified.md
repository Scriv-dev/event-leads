# Better-than-BCN UK bouncy castle / party hire booking system: verified rules and ranked improvements

Research date: 16 December 2026. This verifies and extends `reports/Bouncy Castle Network research.md` and `research_notes/Bouncy Castle Network research/build_requirements_mvp.md`. The earlier work relied on search snippets. This pass read full primary pages on www.hse.gov.uk, www.pipa.org.uk (including PIPA's API PDF), www.legislation.gov.uk and docs.stripe.com.

**Hosts still blocked from this session:** www.gov.uk, assets.publishing.service.gov.uk (so the CMA guidance PDFs CMA207/CMA209 could not be read), stripe.com (so the pricing pages could not be read; docs.stripe.com works), and open-meteo.com. Old HSE URL `https://www.hse.gov.uk/entertainment/bouncy-castles-safety-advice.htm` now returns 404; the live page is `https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm`.

## Q1. HSE safety rules for play inflatables (PIPA/ADIPS, annual inspection, wind, anchoring, ballast, supervision)

### Takeaway
The current HSE page (updated 10 June 2026) **confirms** most earlier claims and adds hard numbers. It sets an **absolute ceiling of 24 mph (Force 5)**, or lower if the manufacturer says so. It requires **wind and pressure readings to be recorded**, **at least 6 anchor points**, **stakes at least 380 mm x 16 mm**, **163 kg ballast per anchor point** on hard surfaces (or 1600 N anchor bolts), **constant supervision**, an **initial test** and an **annual inspection**. Several of these map directly onto software features: a site-surface checklist, a wind and pressure log, and a certificate register.

### Cited Findings
- Scope: "Health and safety law applies to the supply, hire and use of inflatables for commercial purposes. It does not apply to private, domestic buyers and users." The page applies to devices covered by BS EN 14960:2013. — [HSE: Bouncy castles and other play inflatables: safety advice (updated 2026-06-10)](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- "Most play inflatables will therefore display either a numbered PIPA tag or an ADIPs declaration of compliance (DoC)… You can use their websites to check safety tests have been carried out." — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- **Wind:** "No inflatable should be used in winds above 24mph (38kmph), which is Force 5 on the Beaufort Scale… Certain inflatables may have a lower maximum wind speed." Operators must use an anemometer at regular intervals, or not operate outside, and "These measurements should be recorded. Do not use smartphone weather applications to measure wind speed." — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm). *Correction to the earlier notes: 24 mph is HSE's own stated maximum, not only a "commonly cited" figure. The manufacturer's limit applies only when it is lower.*
- **Pressure:** a manometer is needed (or the device should not be operated), "These measurements should be recorded", and blowers should be checked daily. — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- **Anchoring:** "All inflatables must have at least 6 anchor points." Outdoors, all anchor points must be used, with metal stakes "at least 380mm long and 16mm wide, with a rounded top". Bungee or improvised ropes must never be used. — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- **Ballast:** where stakes cannot be used (e.g. tarmac), "use ballast with anchor points each weighing at least 163kg". Alternatively, "ground anchor bolts with a load rating of 1600N" can be used. Hard standing needs impact-attenuating material. — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm). *This confirms the 163 kg figure, previously sourced only to Hastings Council.*
- **Pre-use checks** include a deflation-rate test "before each use by switching the blowers off". — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- **Supervision:** "There should be constant supervision by at least one suitably trained person". User numbers must stay within the manual or label limit and the height limit, with bigger users kept separate from smaller ones. Entrance matting must be no more than 2 inches deep, and no shoes, glasses or intoxicated users. — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- **Tests:** an "initial test" for a new inflatable, and an annual inspection by a competent person who identifies the inflatable and blower by serial number and reviews previous reports. — [HSE inflatables](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables.htm)
- The HSE "operator's responsibilities" page cited in the earlier notes is part of the **sealed inflatables** guide, not the bouncy castle guidance. It says "at least one person per item of equipment" for land-based units. — [HSE sealed inflatables: operator's responsibilities](https://www.hse.gov.uk/entertainment/fairgrounds/inflatables/operators-responsibilities.htm). *Correction: do not cite it as bouncy castle guidance.*
- **Standard in flux:** PIPA (17 June 2026) says a letter from HSE to BSI about BS EN 14960 "does not affect the operation of the PIPA scheme, the validity of PIPA inspections, or the PIPA tag programme". — [PIPA statement](https://www.pipa.org.uk/pipa-updates/statement-regarding-bs-en-14960-and-pipa-inspection-scheme/)
- Other recent PIPA updates: ball pits came into scheme scope (1 Mar 2026); an operations-manual information sheet IS10 v2 includes "updates to inspection requirements in 2026"; and there is a technical bulletin on evacuation times. — [PIPA homepage news](https://www.pipa.org.uk/)

### Inferences
- **Hire vs operate:** in "dry hire", the customer supervises the unit. HSE's supervision and anemometer duties then fall in practice on whoever operates it. The system should hand the hirer HSE-aligned safe-use instructions plus a supervision acknowledgement in the e-sign agreement. It should also let staffed bookings record the anemometer and manometer readings that HSE says "should be recorded".
- The site checklist should ask about surface type (grass, or hard standing that needs ballast/mats), clearance and power. On hard standing it should flag the "163 kg per anchor point" ballast requirement and the need for crash mats, and add ballast to the van load list automatically.
- The wind feature should use **min(manufacturer max, 24 mph)** as each unit's threshold.

### Gaps
- I did not fetch the ADIPS site (adipsonline.co.uk), so I could not check whether ADIPS DoC lookup is web-only or has an API.
- I did not read the full text of the HSE letter to BSI, so it is unknown whether HSE will move to BS EN 14960-1:2019.

## Q2. PIPA tags: can software verify them automatically?

### Takeaway
**Yes, this is the most important new finding.** PIPA runs a **"PIPA Hub" controller account with a documented REST API (v7.0, 20 Oct 2025)**. It returns device status, the latest inspection result, **CertificateExpiry**, user limits by height band, dimensions, and public PDF certificate and report URLs. Access needs an API key per controller (owner) account and covers only devices assigned to that account. There is also a free public "Check a Tag" web lookup.

### Cited Findings
- The PIPA homepage has public "Check a Tag" and "Check a Report" boxes: "PIPA Tags are the registration plate of inflatables which fall under the PIPA inspection scheme." — [PIPA](https://www.pipa.org.uk/)
- "The PIPA Hub enables controllers to have access to all of their PIPA tagged devices and inspection reports… The PIPA Hub will also allow you to integrate your PIPA device information into other websites or applications using the PIPA API." — [PIPA Hub sign-up](https://www.pipa.org.uk/inflatable-owners/sign-up-to-the-pipa-hub/)
- "API access is per controller account, so you must already be signed up to the PIPA Hub as a controller. You can only access devices which have been already allocated to your account." — [PIPA Hub sign-up](https://www.pipa.org.uk/inflatable-owners/sign-up-to-the-pipa-hub/)
- API authentication uses an `X-API-Key` header with a key shown in the account area. Endpoints are `GET /api/v1/devices/getbytag?tag=…` and `POST /api/v1/devices/getbytags` (JSON int array). — [PIPA API documentation v7.0 (PDF)](https://www.pipa.org.uk/media/qf1orpsr/pipa-api-documentation-v70.pdf)
- The Device model includes:
  - `Result_Value`: 0 invalid, 10 valid, 20 inactive/old tag, 30 lost/stolen, 40 deactivated by PIPA ("should not be used/shown").
  - `Type_Value` (castle, slide, obstacle course, bungee run, etc.), `Tag_Current`/`Tag_Previous`, `Manufacturer`, `SerialNo`, `DateManufactured`, `Owner_Name`.
  - `Size_Length/Width/Height`, and `MaxUsers_HeightTo10m/12m/15m/18m`. These are really max users per height band of 1.0/1.2/1.5/1.8 m; the "m" in the field names stands for metres.
  - `Status_Value` (pass, pass advisory, fail), `CertificateExpiry`, `URL_PDF_Certificate`, `URL_PDF_Report`, `URL_Image_Front`.
  - — [PIPA API PDF](https://www.pipa.org.uk/media/qf1orpsr/pipa-api-documentation-v70.pdf)
- The ReportSummary model gives the report type (initial or annual), status (issued, expired, void, deactivated…), result, `Valid_From`/`Valid_To` (inclusive), inspector and inspection body names, and a history of outcome changes. — [PIPA API PDF](https://www.pipa.org.uk/media/qf1orpsr/pipa-api-documentation-v70.pdf)
- The API documentation shows `{PlatformURL}` as a placeholder; the hub is at hub.pipa.org.uk. — [PIPA API PDF](https://www.pipa.org.uk/media/qf1orpsr/pipa-api-documentation-v70.pdf); [PIPA](https://www.pipa.org.uk/)
- The public tag box calls an internal site endpoint (`/umbraco/Surface/searchSurface/…`) that redirects to a result page. It is not a public API. — PIPA site JavaScript bundle (observed in page source of [pipa.org.uk](https://www.pipa.org.uk/))
- The PIPA Inflatable Safety Charter (press release 28 Sep 2026) is free and voluntary, has nine principles and comes with digital badges. It "does not replace any inspection, certification, training or registration requirements". — [PIPA Charter](https://www.pipa.org.uk/inflatable-safety-charter/)

### Inferences
- **Killer feature over BCN:** in the inventory screen, the operator pastes their PIPA Hub API key. The system then bulk-syncs every unit with `getbytags` nightly. It auto-fills dimensions and user limits, stores the certificate PDF link, and alerts 30/14/7 days before `CertificateExpiry`. It blocks or warns on bookings dated after expiry, and hard-blocks units whose Result is lost/stolen/deactivated or whose status is Fail. Product pages can show a "PIPA tested, valid to dd/mm/yyyy" badge that links to PIPA's public certificate. I found no evidence that BCN or any rival does this (the earlier report lists PIPA tracking as "unconfirmed" for BCN).
- Units outside the scheme or on ADIPS: allow a manual DoC number, expiry date and certificate upload.
- Before production, check whether PIPA's API terms allow a third-party SaaS to store a tenant's key and call the API on their behalf. Ideally get a partner agreement with PIPA.

### Gaps
- API rate limits, terms of use and the production base URL are not stated in the PDF.
- It is unknown whether PIPA offers platform-level (multi-controller) access.

## Q3. Consumer law: CCR 2013 reg 28(1)(h) and CRA 2015 unfair terms

### Takeaway
Reg 28(1)(h) is **confirmed verbatim and in force as of 13 Dec 2026**. The cooling-off Part does not apply to "services related to leisure activities, if the contract provides for a specific date". The CRA 2015 s62 fairness test and Schedule 2 grey list (paras 4–6) are also confirmed. A nuance the earlier notes missed: bouncy castle hire is arguably *goods hire plus delivery*, not purely a "leisure service", so the exemption is likely but not certain.

### Cited Findings
- Reg 28(1): "This Part does not apply as regards the following… (h) the supply of accommodation, transport of goods, vehicle rental services, catering or services related to leisure activities, if the contract provides for a specific date or period of performance." The text is up to date to 13 Dec 2026. Pending DMCC 2024 s279 insertions (reg 7(4A), 27(3A)) are listed but not yet applied. — [legislation.gov.uk CCR 2013 reg 28](https://www.legislation.gov.uk/uksi/2013/3134/regulation/28)
- CRA 2015 s62(1): "An unfair term of a consumer contract is not binding on the consumer." s62(4): a term is unfair if "contrary to the requirement of good faith, it causes a significant imbalance… to the detriment of the consumer." — [CRA 2015 s62](https://www.legislation.gov.uk/ukpga/2015/15/section/62)
- Schedule 2 grey list:
  - para 4: retaining sums when the consumer cancels without equivalent compensation if the trader cancels.
  - para 5: requiring "a disproportionately high sum in compensation or for services which have not been supplied".
  - para 6: a disproportionately high sum when the consumer fails to fulfil obligations.
  - — [CRA 2015 Sch 2](https://www.legislation.gov.uk/ukpga/2015/15/schedule/2)

### Inferences
- **Para 4 bites on weather cancellations:** if the operator cancels for wind or rain and keeps the deposit, but would not compensate the customer in a reverse case, that is grey-listed. Default template: an operator weather cancellation gives a full refund or the customer's choice of credit. A customer cancellation keeps a modest reservation deposit, with later cancellations charged on a sliding scale tied to likely loss (CMA view from earlier notes, which could not be re-read: gov.uk blocked).
- Even if reg 28(1)(h) does not apply (a goods-hire reading), a 14-day cooling-off right would apply only to distance or off-premises contracts. The template should state the exemption but not rely on it alone. A "request early start" consent tick is cheap insurance.

### Gaps
- No case law or CMA statement was found on whether equipment hire with delivery for a party counts as a "leisure activity service". Legal sign-off is recommended.
- The CMA unfair-terms guidance (CMA37) could not be re-read because gov.uk is blocked.

## Q4. DMCC Act 2024: drip pricing and delivery fees in headline prices

### Takeaway
DMCC Act s230 (in force since 6 Apr 2025, per the commentary below) makes the **total price, including "any fees, taxes, charges or other payments that the consumer will necessarily incur"**, material information in any invitation to purchase. Optional delivery charges can be shown separately. If part of the price "cannot reasonably be calculated in advance", the trader must say *how* it is calculated, **with as much prominence** as the price. For bouncy castles, delivery is usually mandatory but varies by postcode. So the compliant pattern is: show the price including delivery once the postcode is known, and before that show the delivery rule as prominently as the hire price. Never add mandatory booking, card or admin fees at checkout.

### Cited Findings
- s230(2)(b)–(c): an invitation to purchase must include "the total price of the product" or, "if, owing to the nature of the product, the whole or any part of the total price cannot reasonably be calculated in advance, how the price (or that part of it) will be calculated". — [DMCC Act 2024 s230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)
- s230(2)(g): "any freight, delivery or postal charges… not included in the total price of the product but which the consumer may choose to incur (or where those additional charges… cannot reasonably be calculated in advance, the fact that they may be payable)". — [DMCC s230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)
- s230(4): "the total price of a product includes any fees, taxes, charges or other payments that the consumer will necessarily incur if the consumer purchases the product." — [DMCC s230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)
- s230(5): the information on how the price is calculated must "enable the consumer to calculate the total price" and "be set out with as much prominence" as the total price. — [DMCC s230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)
- s230(10): an "invitation to purchase" is information that "indicates the characteristics of a product and its price" and enables a purchase decision. So a product page showing a price counts. — [DMCC s230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)
- The CMA has published final price transparency guidance (CMA209), which commentators say sits alongside CMA207. They say that "mandatory delivery charges… must be included in the total price", but Taylor Wessing notes the final version dropped a draft section on delivery fees. This was **not verified against the PDF (blocked)**. — [Osborne Clarke](https://www.osborneclarke.com/insights/uk-cma-finalises-guidance-price-transparency-under-dmcca-and-begins-enforcement-action); [Reed Smith](https://www.reedsmith.com/articles/full-price-no-surprises-cma-s-final-price-transparency-guidance-arrives/); [Taylor Wessing](https://www.taylorwessing.com/en/insights-and-events/insights/2025/04/dmcca-drip-pricing); [CMA209 PDF (not fetched)](https://assets.publishing.service.gov.uk/media/691b10065a253e2c40d705d9/Price_transparency_-_CMA209_.pdf)
- Schedule 20 para 23 bans describing something as "free" if the consumer must pay more than the unavoidable cost of delivery etc. This is relevant to "free delivery" claims. — [DMCC Sch 20](https://www.legislation.gov.uk/ukpga/2024/13/schedule/20)

### Inferences
- Product requirement: **postcode-first pricing**. Ask for the postcode (stored in a cookie) before or alongside prices. Every product card then shows an all-in price ("£95 delivered to SK4"). Before a postcode is entered, show "+ delivery from £X, calculated by distance from [depot]: £Y per mile over Z miles", in the same font size as the price. Fold mandatory card surcharges, booking fees or "setup" fees into the price; the system must not let tenants configure them as checkout add-ons. Optional extras (generator, extra time, overnight) can stay separate.
- A per-tenant "DMCC price display" lint in the admin should warn when a mandatory fee is configured. BCN pages were not inspected for this, so this is a compliance-by-default differentiator, not a proven BCN failure.
- Penalties: the CMA can now fine directly under the DMCC regime (commentary above). Commentary figures were not verified and are not repeated here.

### Gaps
- The exact CMA209 wording on location-dependent delivery charges was not read (assets.publishing.service.gov.uk is blocked).

## Q5. Stripe: deposits, saved cards, off-session balance, SCA/MIT, Connect, fees, Terminal and Tap to Pay, Payment Links

### Takeaway
The docs **confirm** the deposit-then-balance pattern:
- **Save during payment** with `setup_future_usage=off_session`.
- **The MIT rule:** the card is authenticated when saved and the customer agrees via a mandate.
- **Recovery:** an off-session failure returns HTTP 402 / `requires_payment_method`. On `authentication_required`, the customer is brought back to confirm with the PaymentIntent's client secret.

The docs also **confirm** Connect direct charges with `application_fee_amount`, which must be below the charge amount, and Stripe adds no fees on the application fee itself. There are two new caveats:
- The platform pricing tool does **not** apply to direct charges on Standard accounts.
- On legacy Express or Custom accounts, direct charges bill connected accounts at standard rates.

Tap to Pay on iPhone and Android exists in the Terminal SDKs. UK pricing and UK Connect fees could **not** be verified (stripe.com is blocked).

### Cited Findings
- Checkout can save a card during payment with `payment_intent_data[setup_future_usage]=off_session`. Stripe recommends "custom text to link out to any relevant terms regarding the usage of saved payment information". — [Stripe: save during payment](https://docs.stripe.com/payments/save-during-payment)
- MIT: "Payments made with saved cards when the customer isn't present… might qualify as merchant-initiated transactions (MITs). These payments technically fall outside the scope of SCA… To use merchant-initiated transactions, you authenticate the card when it's being saved. You must also secure agreement from the customer (through a mandate)". There is no liability shift. Applicability: EEA, Switzerland and UK. — [Stripe SCA exemptions](https://docs.stripe.com/payments/3d-secure/strong-customer-authentication-exemptions)
- UK merchants get TRA exemptions for "qualifying low risk transactions up to 220 GBP". This helps on-session deposit checkouts under £220 avoid 3DS. — [Stripe SCA exemptions](https://docs.stripe.com/payments/3d-secure/strong-customer-authentication-exemptions)
- Off-session failure: "the request also fails with a 402 HTTP status code and the status of the PaymentIntent is requires_payment_method. You must notify your customer to return to your application… If the payment failed due to an authentication_required decline code, use the declined PaymentIntent's client secret with confirmPayment". — [Stripe: save and reuse](https://docs.stripe.com/payments/save-and-reuse)
- Direct charges:
  - "Create direct charges when customers transact directly with a connected account, often unaware of your platform's existence". Checkout uses the connected account's branding.
  - `application_fee_amount` "must be positive and less than the amount of the charge". "There are no additional Stripe fees on the application fee itself." If less than authorised is captured, the full fee is still collected.
  - — [Stripe direct charges](https://docs.stripe.com/connect/direct-charges)
- Platform pricing tool:
  - It is only for platforms that pay Stripe fees.
  - "Standard accounts: Pricing schemes don't apply to direct charges. Custom and Express accounts: Pricing schemes apply to direct card payments only if your platform pays the Stripe fees for the payment and uses IC+ pricing."
  - Explicit fees on a PaymentIntent override the scheme.
  - — [Stripe platform pricing tools](https://docs.stripe.com/connect/platform-pricing-tools)
- Account types:
  - Stripe now recommends "controller properties instead of account types" (Accounts v2 for new platforms).
  - "There's an additional cost for using Express or Custom connected accounts."
  - "Using direct charges on legacy Express or Custom accounts charges connected accounts directly at standard sticker rates rather than billing the platform."
  - — [Stripe Connect account types](https://docs.stripe.com/connect/accounts)
- Tap to Pay:
  - On iPhone: Visa, Mastercard, Amex and Discover contactless, NFC wallets, with PIN entry supported. It is included in the Terminal iOS and React Native SDKs. Platforms are bound by Apple's Acceptance Platform terms.
  - On Android: works on compatible NFC Android devices through the Terminal Android or React Native SDK; emulators are not supported.
  - — [Stripe Tap to Pay (iPhone)](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay); [Stripe Tap to Pay (Android)](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay?platform=android)
  - UK availability: the docs page did not list countries. An older Stripe newsroom item listed the UK for the Android beta. — [Stripe newsroom (via search)](https://stripe.com/cn/newsroom/news/tap-to-pay-android); [Stripe support](https://support.stripe.com/questions/tap-to-pay-on-iphone-and-stripe-terminal)
- Payment Links vs Invoicing:
  - Payment Links are "Anyone with the link" and reusable.
  - Invoices target "Specific individuals or businesses" and can "Auto-charge the payment method on file".
  - So for per-booking balance requests, a one-off Checkout Session or a Stripe Invoice fits better than a reusable Payment Link.
  - — [Stripe Payment Links](https://docs.stripe.com/payment-links)
- UK card pricing (1.5% + 20p standard UK cards; 2.5% + 20p EEA) comes **only from a search summary** of stripe.com/gb/pricing, which I could not fetch. — [Stripe GB pricing (not fetched)](https://stripe.com/gb/payments/pricing)
- UK Connect pricing was **not verified**. Search results showed €2 per monthly active account plus 0.25% + €0.10 per payout (EE page) and $2 per active account (US) under "You handle pricing", and £0.50 per payout on a UK page under "Stripe handles pricing". — [Stripe Connect pricing EE](https://stripe.com/ee/connect/pricing); [Stripe Connect pricing](https://stripe.com/connect/pricing)

### Inferences
- **Recommended architecture:**
  - Connected accounts where **Stripe handles pricing and the connected account pays fees** (the controller/Standard-like model). The tenant is merchant of record and owns refunds and disputes.
  - Direct charges with a small explicit `application_fee_amount`, or no fee plus a flat SaaS subscription via Stripe Billing.
  - This avoids the per-active-account Connect fee that applies when the platform "handles pricing". It needs confirmation against the UK Connect pricing page.
- **Balance flow:**
  - Deposit on-session through Checkout or the Payment Element with `setup_future_usage=off_session` and mandate text ("We'll charge the £X balance on [date − N days]").
  - A scheduled job then creates an off-session PaymentIntent.
  - On 402/`authentication_required`, send an SMS or email link to a hosted page that confirms the same PaymentIntent. Use a single-use Checkout Session or Invoice, not a reusable Payment Link.
- **Replacing cash on delivery:** a driver app with Tap to Pay (Terminal SDK) lets drivers take balances or damage charges on the doorstep, with no card reader. Bank transfer and cash recording stay available.
- Apple Pay and Google Pay come with Checkout/Payment Element. Apple Pay on connected accounts needs domain registration per tenant domain. I did not read [docs.stripe.com/apple-pay](https://docs.stripe.com/apple-pay) in detail; this is a gap.

### Gaps
- Live UK prices for cards, Connect, Terminal and Tap to Pay are blocked (stripe.com). Confirm Tap to Pay on iPhone UK availability on a Stripe page.
- Whether Accounts v2 changes fee responsibility for new platforms was not read in detail.

## Q6. Ranked improvements over BCN

### Takeaway
The strongest differentiators backed by primary sources are:
1. **PIPA API-synced safety register** (the API is documented; no rival was found doing it).
2. **Stripe deposit plus automatic off-session balance** (BCN relies on Worldpay, PayPal or Square; Stripe was unconfirmed for BCN in the earlier report).
3. **DMCC-compliant all-in postcode pricing.**
4. **Wind-threshold alerts per booking**, based on HSE's 24 mph cap.

Several other items are table stakes, where BCN already competes: route planning, a driver app, SMS, and SEO sites.

### Cited Findings (evidence base per item; BCN facts are from the earlier report, which was snippet-based)
- BCN payments run through the operator's own Worldpay, PayPal or Square, with "No reliable source confirms Stripe support". No Xero or QuickBooks was seen (competitor claim). PIPA tracking, e-sign and delivery-pricing method were all unconfirmed. — [earlier report](/home/user/event-leads/reports/Bouncy%20Castle%20Network%20research.md), citing [BCN Terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions), [RentKit](https://rentkit.com/competitor-comparison/rentkit-vs-bouncy-castle-network)
- BCN already advertises drop sheets, route planning with a driver app, SMS confirmations, delivery areas, bundles and a CRM. — earlier report (same sources)
- For the safety, legal and payment evidence, see Q1–Q5 above.

### Ranked list (value to operator H/M/L; build effort S/M/L)

| # | Improvement | Operator value | Effort | Evidence / why it beats BCN |
|---|---|---|---|---|
| 1 | **Stripe deposit + saved card + auto off-session balance charge**, with a 402/SCA fallback link, Apple/Google Pay, refunds, and weather credits in a ledger | H | M | Stripe MIT and save-and-reuse docs (Q5). Removes balance chasing and cash on the day. BCN uses Worldpay, PayPal or Square with no Stripe confirmed |
| 2 | **PIPA API safety register**: nightly `getbytags` sync, expiry alerts, booking block after `CertificateExpiry` or on lost/stolen/deactivated/fail, auto-filled user limits and dimensions, public certificate badge on product pages; ADIPS/manual fallback | H | S–M | PIPA API v7.0 (Q2). Unique and trust-building. Also serves the HSE annual-inspection duty |
| 3 | **DMCC all-in pricing by postcode**: postcode-first catalogue, "delivered" prices, prominent delivery formula before the postcode, mandatory fees blocked at checkout, "free" claim lint | H (legal risk reduction) | S–M | DMCC s230(2),(4),(5), Sch 20 para 23 (Q4) |
| 4 | **E-sign hire agreement + site checklist**: surface (grass/hard standing → 163 kg ballast + mats), space incl. clearance, power/13A or generator, indoor height, supervision acknowledgement, HSE safe-use sheet; timestamped and stored | H | M | HSE anchoring, ballast, supervision and matting rules (Q1). CRA-fair default T&Cs (Q3) |
| 5 | **Wind alerts per booking**: forecast gust vs min(manufacturer max, 24 mph) at 72h/24h/morning-of, with suggested customer messages and a one-click weather reschedule or credit | H | M | HSE 24 mph and manufacturer limit (Q1). A forecast only warns; the on-site anemometer remains the legal check (HSE bans phone apps for measurement). Forecast API not verified (open-meteo blocked) |
| 6 | **Driver app: Tap to Pay balance/damage collection + proof of delivery** (photos, anemometer and manometer readings, deflation-test tick) | M–H | M–L | Stripe Tap to Pay docs (Q5). HSE "measurements should be recorded" (Q1) |
| 7 | **Customer self-service portal**: pay balance, reschedule within availability, take weather credit, upload site photos, sign agreement | M–H | M | Lowers admin load. Reschedule and credit paths make the weather policy fair under CRA Sch 2 para 4 (Q3) |
| 8 | **VAT-correct invoices/receipts + Xero/QuickBooks sync** | M | M | BCN lacks them per competitor claims (earlier report). VAT threshold of £90k from earlier notes |
| 9 | **Fast modern SEO sites** (SSR, JSON-LD LocalBusiness/Product, service-area pages) **with a migration that preserves rankings** (301 maps from BCN `booking.aspx`/`pages/…` URLs) | H (acquisition) | M–L | The earlier report found BCN's moat is SEO plus directory. Switching without losing rankings is the adoption blocker |
| 10 | **Smarter delivery zones + route optimisation**: distance/drive-time pricing from the nearest depot, multi-drop optimised runs, van capacity and load lists (incl. ballast) | M | L | BCN already has route planning, so this is parity-plus. Ties into #3 for pricing |
| 11 | **Reviews collection** (automatic post-event Google review request, PECR-compliant) | M | S | Cheap growth lever. PECR consent from earlier notes |
| 12 | **Multi-depot + staff roles/permissions** (driver, office, owner; per-depot stock and transfers) | M (larger firms) | M–L | Earlier report: BCN complaints include limits for larger firms |
| 13 | PIPA Safety Charter badge and supervisor-video links in confirmations | L–M | S | [PIPA Charter](https://www.pipa.org.uk/inflatable-safety-charter/) |

### Inferences
- Suggested build order by value per effort: **2, 3, 1, 4, 5, 11**, then 7, 6, 8, 9, then 10 and 12. Item 9 (migration-safe SEO) is a commercial prerequisite to win BCN customers, whatever its effort.
- Positioning line: "the only booking system that checks your PIPA certificates for you, charges balances automatically, and keeps your prices DMCC-compliant".

### Gaps
- BCN's current feature set (Stripe, Xero, e-sign, PIPA) was not re-verified, because BCN sites were not fetched in this pass. Treat "BCN lacks X" as unconfirmed.
- Operator willingness to pay for each feature is unmeasured.
