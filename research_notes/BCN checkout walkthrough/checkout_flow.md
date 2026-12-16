# BCN operator checkout walkthrough (observed 16 Dec 2026)

Method: Playwright (Chromium, 1280x900 desktop and 390x844 mobile) and curl. I went through the BCN demo site (bouncetime.bouncycastlenetwork.co.uk) to the last screen before the final button, and through the operator sites read-only. Nothing was submitted. The final "Book This Item Now!" button was never pressed, on any site, demo included. On the real sites I opened the basket page and left it untouched: no field filled, no option chosen. The write calls (PlaceBooking, SaveSignature, SetOptIn, SaveDeliveryArea and others) were also blocked at the network layer. Test date: Saturday 16 Jan 2027 on operator sites; 9 Jan 2027 on the demo. Screenshots are in `screens/`: `demo_*` for the demo, `op_<site>_0N_*` for the operators.

Network caveats:
- This network blocks ajax.aspnetcdn.com (MicrosoftAjax), the Telerik CDN (d2i2wahzwrm1n5/d35islomi5rx1v.cloudfront.net), cdnjs, Mapbox, Google/Facebook trackers and tawk.to chat. As a result, clicking a date in the calendar did nothing here. I used the `&date=` URL parameter instead, which the server handles directly.
- Every request took about 5 s through the proxy, so the absolute load times below are inflated. A mobile booking page that aborted the blocked hosts quickly loaded in about 1.5 s.

## Which sites are BCN-powered

### Takeaway
All 10 reachable sites are BCN. Each shows "Powered by BCN" and/or loads assets from bouncycastlenetwork-res.cloudinary.com. Seven share an identical booking engine (`/booking.aspx?id=<product>` → `/booking2.aspx?castle=<id>`). I could not find a product link on the two web1 subdomains, so I did not walk them.

### Cited Findings
- The demo, king-of-the-castles.com, bouncenpaint.co.uk, gobouncy.co.uk, born2bounce.co.uk, adsbouncycastles.co.uk, jollyjumpingcastles.com, inflatable-heaven.co.uk, happy-hopperz.web1 and ben-n-jacks-2.web1 all return BCN markers ("BouncyCastleNetwork" in markup, and 15–80 references to bouncycastlenetwork-res.cloudinary.com) — [demo](https://bouncetime.bouncycastlenetwork.co.uk/), [King of the Castles](https://www.king-of-the-castles.com/), [Go Bouncy](https://www.gobouncy.co.uk/)
- Product pages link "Book Online" and "Check Availability" to the same URL, `/booking.aspx?id=<id>#bookingForm`, on every walked site — [ADS](https://www.adsbouncycastles.co.uk/category/all-products/187/helter-skelter-bouncy-slide), [Born 2 Bounce](https://www.born2bounce.co.uk/category/soft-play-party-hire/298/unicorn-deluxe-soft-play-and-bouncy-castle-package-235)
- ben-n-jacks-2.web1 served a cookieless-session URL (`/(S(…))/`), which points to an old ASP.NET config. Neither web1 homepage exposed a `/category/<cat>/<id>/` product link, so I did not walk them — [Ben n Jacks](https://ben-n-jacks-2.web1.bookingonline.co.uk/), [Happy Hopperz](https://happy-hopperz.web1.bookingonline.co.uk/)

### Inferences
- The stack is ASP.NET WebForms (ViewState, `__doPostBack`, Telerik RadCalendar, AjaxControlToolkit) for steps 1–2, plus a newer Vue 3 basket app for step 3. That newer app is `Platform/features/bopr-feature-basket-checkout-control/Live/index.0.13.9.min.js` (767 KB) on BCN's Cloudinary.

### Gaps
- I could not walk the two web1 sites.
- Three sites (Born 2 Bounce, Jolly Jumping, Inflatable Heaven) render "Click Here to Continue" under a different control ID, and my script stopped there. Their basket config is therefore unobserved, although their step 1–2 behaviour matched the others.

## Step 1–2: product page, date choice and availability

### Takeaway
The product page shows a "From £X" or "Price: £X" headline. Clicking Book Online opens `booking.aspx`, which has an inline calendar and a "just one day / more than one day" radio. Choosing a date returns "Congratulations - the product is available on that date", then "Item/Product Price" and **"Total Price (excluding delivery)"**, then "Click Here to Continue". The calendar does not mark any date as unavailable in advance; only past dates are greyed out.

### Cited Findings
- Demo product page: "Price: From £75 … Available Overnight for an extra £40". Booking page text after date 2027-01-09: "Congratulations - the product is available on that date. Item Price: £75 Total Price (excluding delivery): £75 Click Here to Continue" — [demo booking](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224&date=2027-01-09) (screens/demo_03_date_prefilled.png)
- The same wording appears on real operators, e.g. "Product Price: £250 Total Price (excluding delivery): £250" — [Inflatable Heaven](https://www.inflatable-heaven.co.uk/booking.aspx?id=17&date=2027-01-16); "Product Price: £150 …(excluding delivery): £150" — [Jolly Jumping](https://www.jollyjumpingcastles.com/booking.aspx?id=1296&date=2027-01-16)
- The calendar is a Telerik RadCalendar. Its bookable range is today to +2 years (`[[2026,12,16],[2028,12,15]]`). Only past days carry "DisabledCalendarDate Unselectable". Today (16 Dec) and Christmas Day were selectable and "available" on the demo — [demo booking](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- A past date (2026-12-01) or a date beyond 2 years (2029-06-02) passed via URL produced **no message at all**: no error, no availability text and no Continue button — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224&date=2026-12-01) (screens/demo_09_past_date.png)
- The demo booking page carries long operator free text above the calendar: seasonal collection times, "WE ARE HAVING ISSUES WITH GMAIL…", AOL warnings, and a health-and-safety notice. The notice says there must be no hard-surface setup without a hard-standing option, anchoring needs 163 kg per point, and a 13 A socket must be within 25 m. It ends: "If we arrive… and we are unable to set it up… full payment will still have to be made" — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- King of the Castles' product page offers a separate "Generator Enquiry Form" next to Book Online — [King of the Castles](https://www.king-of-the-castles.com/category/generator-hire/1137/10kva-diesel-generator)

### Inferences
- Availability is checked one product and one date at a time, after the click. Unavailable dates are not visible in advance.
- I did not find an unavailable date to see the "not available" wording.

### Gaps
- I did not test the multi-day ("more than one day") branch. Selecting it triggers a postback that this network's blocked scripts prevented.
- I did not see the unavailable-date message.

## Step 3: the basket/booking form (booking2.aspx, Vue app)

### Takeaway
This is a single long page, not a wizard. The form stays greyed out until a **delivery area is picked from a dropdown of postcode districts** (there is no free-text postcode entry on any walked site). After that the sections are:
1. extras
2. "add other item"
3. contact details
4. address
5. access details (surface, access route, delivery time slot, party start, overnight, collection time, party end, occasion, used by)
6. discount code
7. notes and "how did you find us"
8. terms checkbox **plus a drawn signature**
9. a marketing opt-in
10. (optional) tips
11. payment option radio
12. the final "Book This Item Now!" button

The app saves each field to the server session as you go, and calls `SaveCustomerDetails` even when the page first loads.

### Cited Findings
- The page title is "Booking Form - 09 January 2027". The app mounts at `#boprShoppingBasket` and calls `Services/ShoppingBasket/ShoppingBasketService.asmx/*`. Method names include GetBasketSettings, SaveDeliveryArea, SelectSurfaceTypeOption, SelectDeliveryTime, ToggleOvernight, ToggleDamageWaiver, SetDiscountCode, SetOptIn, ToggleTermsConditions, SaveSignature, SelectTip, SetCheckoutOption, PostcoderSearch and PlaceBooking — [checkout bundle](https://bouncycastlenetwork-res.cloudinary.com/raw/upload/Platform/features/bopr-feature-basket-checkout-control/Live/index.0.13.9.min.js)
- Delivery-area lists:
  - Demo: 29 entries such as "NN14" and "PE8 5", plus "My Post Code Is Not Shown"
  - King of the Castles: 129 entries mixing districts and towns ("Birmingham", "Liverpool", and a typo "CW1O")
  - Go Bouncy: 153 entries
  - Bounce n Paint: 103 entries ("m5" and "M5" both listed)
  - ADS: 105 entries ("Bl0", "Leigh")
  - Sources: [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224), [King](https://www.king-of-the-castles.com/booking.aspx?id=1137), [Go Bouncy](https://www.gobouncy.co.uk/booking.aspx?id=247), [Bounce n Paint](https://www.bouncenpaint.co.uk/booking.aspx?id=109), [ADS](https://www.adsbouncycastles.co.uk/booking.aspx?id=187)
- Demo "My Post Code Is Not Shown" message: "We cover / deliver to all the UK but you will need to Contact Us to book over the phone… If you book-online without contacting us first you are fully aware that there could be a minimum delivery fee of £125 added to the booking. All bookings will incure a delivery fee (DELIVERY IS NOT FREE)" — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224) (screens/demo_06_area_not_shown.png)
- Each delivery area carries its own `Surcharge`, `MinimumOrderValue`, active `Months` and `Message`. On the demo, NN14 had Surcharge 0 and the basket total stayed "Product Total £75" after selecting it — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224) (screens/demo_07_area_NN14.png)
- Config flags in the bundle and settings show further delivery options: `IsPpm` (likely price per mile, false on all sites seen), `AllowCustomerCollection`, `IsCollectionOnly`, `ShowMap` (Mapbox/Leaflet map, true everywhere) and `EnforceDeliveryAreaTown`. A Mapbox address search ("Enter the 1st line of your address") and Postcoder lookups also exist in the code — [bundle](https://bouncycastlenetwork-res.cloudinary.com/raw/upload/Platform/features/bopr-feature-basket-checkout-control/Live/index.0.13.9.min.js)
- Demo extras are shown inline with prices, e.g. "Didicars X 4 (+£45) (Max: 2)", "Staff Supervision - 5pm - 9pm (+£35)" — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- Demo contact fields:
  - Title*: 17 options, including "Wizard", "Princess" and "King"
  - Full Name*, Email*, Home Phone, Mobile*
  - a "Use delivery address" button
  - Company, House no., Address Line 1*, Line 2, Town*, Postcode*
  - The UK phone validation message is "Must be valid UK phone number"; the email message is "Email Address Is Invalid"
  - Source: [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224) (screens/demo_05_basket_form.png)
- Demo access details:
  - "The item will be:*" with surcharges, e.g. "Outdoors on Concrete (+£50)", "Outdoors on Tarmac (+£50)", "Outdoors on Grass" free
  - access route ("Accessible from street / Through a building / Drive on access")
  - Delivery Time*: "Any time between 7:00AM and 12:00PM (FREE)", or a specific 15-minute slot at "+£10"
  - "Booking is overnight?* No / Yes (+£40)"
  - "Collection Time (max 12 hours)"
  - party start and finish times
  - Hire Occasion, and "used by: Children / Adults / Adults & Children"
  - Source: [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- Surface surcharges on real operators: King +£10 for artificial grass, hard surface or under cover; ADS +£10 indoors-hard and outdoor-hard; Go Bouncy and Bounce n Paint £0 — [King](https://www.king-of-the-castles.com/booking.aspx?id=1137), [ADS](https://www.adsbouncycastles.co.uk/booking.aspx?id=187)
- Terms: on all five configs observed, `RequireAcceptance: true` and `RequireSignature: true`. The UI shows an unticked checkbox, "Please check to confirm you have read our Terms & Conditions*", linking to a popup (`/ajax/snippet-popup.ashx?terms=1`), then a signature canvas with the label "Please sign above" and a "Clear Signature" button — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224), [Go Bouncy](https://www.gobouncy.co.uk/booking.aspx?id=247)
- King of the Castles adds a custom required question: "…do you agree with our cancellation policy… Please Select.. / Yes" — [King](https://www.king-of-the-castles.com/booking.aspx?id=1137)
- Marketing opt-in: an **unticked** checkbox in every case where it appeared ("I agree to receive marketing emails"; the demo adds "Special Offers / Discount Vouchers"). ADS has the opt-in switched off. I found no SMS consent checkbox — [Bounce n Paint](https://www.bouncenpaint.co.uk/booking.aspx?id=109), [ADS](https://www.adsbouncycastles.co.uk/booking.aspx?id=187)
- Discount code field: enabled on all five configs. Optional damage-waiver module: off on all five. Tips: on at Go Bouncy only, with options "25%: (+£25) = £125" down to "£1 = £101" and "Not this time, thanks" — [Go Bouncy](https://www.gobouncy.co.uk/booking.aspx?id=247)
- No account creation or login appears anywhere in the flow. The customer record is created as a guest (GUID) in the session — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)

### Inferences
- Delivery is priced by named area, not by distance, and in effect it is "call us" for anything else. Because the price box shows only "Product Total" until an area is chosen, the delivered price first appears in the basket, after the customer has committed to the form.

### Gaps
- I did not see real operators' area surcharges, because I did not select areas on live sites.
- I did not test address or Postcoder search or the map, because Mapbox is blocked here.
- I could not observe client-side validation messages: pressing the final button was refused and is in any case out of bounds.

## Step 4: payment options, deposits and amounts

### Takeaway
Payment is a required radio near the bottom of the form: deposit / full / "don't pay now", with amounts shown in brackets. Deposit is a percentage (20–50%), optionally with a minimum. The gateway is named only in operator free text (Worldpay, PayPal, Square). Pay-later and cash-on-delivery are configurable.

### Cited Findings
- Demo: "(£25.00) - Pay 25% or £25 which ever is greater booking fee part payment with debit or credit card / (£75.00) - Pay full amount with debit / credit card". Config text "Text_ImmediatePayment": **"2.5% Card Surchage Fee."** — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- King of the Castles: "Require help first? No Payment - your booking will be held for 7 days whilst we finalise details with you. / (£240.00) - Pay 50% deposit - required to secure your booking / (£480.00) - Pay in full - Required at least 7 days before event" — [King](https://www.king-of-the-castles.com/booking.aspx?id=1137)
- Bounce n Paint: "You have three options…" (only two are shown): "(£18.00) - Pay 20% booking fee with World Pay / (£90.00) - Pay full amount with World Pay … not a binding contract until you have either paid a 20% Booking fee or paid in full" — [Bounce n Paint](https://www.bouncenpaint.co.uk/booking.aspx?id=109)
- Go Bouncy: "Pay cash on delivery / (£100.00) - Pay full amount with Sqaure". The intro text says "simply choosing to Pay by Paypal" and "sorry we do not except card payments on the delivery date… completing this order form is a binding contract". The deposit option is disabled — [Go Bouncy](https://www.gobouncy.co.uk/booking.aspx?id=247)
- ADS: "(£50.00) - Pay 20% deposit / (£250.00) - Pay full amount … completing this order form is a binding contract.s." — [ADS](https://www.adsbouncycastles.co.uk/booking.aspx?id=187)
- Payment-related settings fields: Deposit/Full/DontPayNow allowed, PercentDepositAmount, PercentDepositRounding, SpecificDeposits, DepositNameString ("Booking Fee"/"Deposit"), and discounts or surcharges per payment type (DiscountPercentOnFullPayment, e.g. 10 configured but disabled at Go Bouncy). The bundle's only gateway string is "Square" (14 hits); PayPal and Worldpay are not named in it — [bundle](https://bouncycastlenetwork-res.cloudinary.com/raw/upload/Platform/features/bopr-feature-basket-checkout-control/Live/index.0.13.9.min.js)
- Demo sidebar card logos: Visa, Mastercard, Amex, Direct Debit and Worldpay — [demo](https://bouncetime.bouncycastlenetwork.co.uk/) (screens/demo_05_basket_form.png)

### Inferences
- The gateway hand-off happens after PlaceBooking, which suggests the booking is created before payment (King explicitly "holds" unpaid bookings for 7 days).
- A percentage card surcharge on consumer payments, like the demo's 2.5%, would be unlawful in the UK under the Consumer Rights (Payment Surcharges) Regulations 2012 as amended in 2018. This is an inference: I did not see the surcharge applied.

### Gaps
- The payment pages themselves (Worldpay, PayPal, Square) were not reached, by design.
- I found no Afterpay, Apple Pay or Google Pay on the walked sites.

## All-in pricing (DMCC Act 2024)

### Takeaway
Delivery is **never included** before checkout. The booking page explicitly says "Total Price (excluding delivery)". On one VAT-registered operator, the product page price also excluded VAT.

### Cited Findings
- "Total Price (excluding delivery)" appears on the demo, Inflatable Heaven and Jolly Jumping booking pages — [Jolly Jumping](https://www.jollyjumpingcastles.com/booking.aspx?id=1296&date=2027-01-16)
- King of the Castles: product page "Price: £400". Basket totals: "Product Total 400, VAT 80", giving a full payment of £480 — [King product](https://www.king-of-the-castles.com/category/generator-hire/1137/10kva-diesel-generator), [King booking](https://www.king-of-the-castles.com/booking.aspx?id=1137)
- Unavoidable add-ons are revealed only inside the form: surface surcharges of +£10 to +£50, a timed-delivery fee of +£10, and the demo's warning of a possible £125 minimum delivery fee — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)

### Inferences
- Pricing that excludes delivery and VAT on the product and availability pages looks hard to square with DMCC drip-pricing rules for consumer bookings. This is a researcher inference, not legal advice.

## Configurable vs fixed

### Takeaway
Fixed by BCN: the page structure, step order, section layout, terms checkbox styling, button wording defaults, the delivery-area-dropdown model and the "(excluding delivery)" label. Per operator: nearly every label and text block, the lists (areas, surfaces, occasions, titles, "how found"), the surcharges, deposit percentage or amount, which payment options appear, tips, opt-in on or off, signature, minimum order, multi-product discount, VAT display and extra custom questions.

### Cited Findings
- Settings groups returned by GetBasketSettings: Access, Customer, DamageWaiver, Delivery, Display (about 110 text keys), EndUser, Occasion, Ordering, Region, Surface, Tax, Tips, MoreInfo, Checkout, TermsConditions and DiscountCode — [demo settings](https://bouncetime.bouncycastlenetwork.co.uk/Services/ShoppingBasket/ShoppingBasketService.asmx/GetBasketSettings)
- Per-site values seen:

  | Site | Deposit | Pay-later | Minimum order | Other |
  |---|---|---|---|---|
  | King | 50% | yes | £40 | VAT shown |
  | Bounce n Paint | 20% | — | £50 | |
  | ADS | 20% | — | — | opt-in hidden |
  | Go Bouncy | deposit off | cash on delivery | — | tips on |
  | Demo | 25% or £25 min | — | £75 | 10% off for 5+ items |

  Sources: [King](https://www.king-of-the-castles.com/booking.aspx?id=1137), [Go Bouncy](https://www.gobouncy.co.uk/booking.aspx?id=247)

### Inferences
- Because so much is operator free text, contradictions slip through: "three options" with two shown, "Pay by Paypal" next to a Square option, typos such as "Sqaure" and "contract.s". BCN does no copy QA.

## Technical, UX and accessibility friction

### Cited Findings
- The booking flow depends on third-party CDNs: ajax.aspnetcdn.com and the Telerik cloudfront CDN. When they are blocked, the calendar does nothing and the page throws "Sys is not defined". All the walked sites share this dependency — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- The basket's 96 of 116 form controls have no programmatic label. They include the surface, access, delivery, overnight, collection, occasion and end-user selects and the quantity inputs. Select IDs contain spaces ("Delivery Area"). 83 of 95 images have no alt attribute. `html lang="en"` is set — [demo basket](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- Mobile (390 px): no horizontal overflow. The basket starts 612 px down a page about 4,700 px tall; the booking page is about 4,350 px — screens/demo_10_mobile_booking.png, demo_11_mobile_basket.png
- Cookie banner: none detected on any of the 10 homepages. Google Analytics/gtag, the Facebook SDK and tawk.to chat load without consent (they were blocked by this network, but the tags are present) — [demo](https://bouncetime.bouncycastlenetwork.co.uk/)
- Customer details are posted to the server as they are typed (`SaveCustomerDetails`, fired even with empty fields on load). That allows abandoned-basket capture without any disclosure — [demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=224)
- Load times through this proxy: homepage about 5.5–7.8 s, product page about 6–16 s (ADS 16 s), booking page about 1.4–11 s — measured.

### Gaps
- I did not test validation error copy (final submit was out of bounds), the multi-day flow, the unavailable-date message, address search, or real per-area delivery charges.
