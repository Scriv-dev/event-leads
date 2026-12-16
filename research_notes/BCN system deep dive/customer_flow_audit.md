# BCN end-customer booking experience: walkthrough and audit (December 2026)

**Method and access (read first).** On 16 Dec 2026 I browsed the reachable hosts live, read-only, with curl and Playwright (Chromium, deviceScaleFactor 1). I ran postcode/date searches on the directory, but made no bookings, accounts or payments.
- **Reachable:** www.bouncycastlehire.co.uk (the directory), pay.bookingonline.co.uk (a mirror of the directory), and www.bouncycastlenetwork.co.uk / .com / www.bookingonline.co.uk (all serve the same BCN marketing site).
- **Blocked by this session's proxy (HTTP 403):** every operator booking site, whether on a `*.web1.bookingonline.co.uk` subdomain or the operator's own domain; bcnwebsites.co.uk (www. redirects there); themes-us.bookingonline.co.uk (BCN's theme demo gallery); files.bookingonline.co.uk; and bouncycastlenetwork-res.cloudinary.com, BCN's image and JS CDN.
- **Consequences:** (a) the operator-side steps (product page → basket → checkout) **could not be observed**; (b) the directory's product images and some JS (jQuery, WebForms scripts, Google Tag Manager) failed to load in my runs. Screenshots therefore show grey "loading" placeholders instead of product photos, and timing figures include some blocked-request noise.
- **Screenshots:** saved in `/home/user/event-leads/research_notes/BCN system deep dive/screens/`. The ones referenced below are dir_01–dir_16, pay_01 and bcn_01–02.

# BCN customer booking flow and technical/UX audit

## Q1. Directory (bouncycastlehire.co.uk): search, ranking, listings, hand-off

### Takeaway
The directory searches by postcode, date and age range, and returns every available product from nearby BCN operators **sorted by distance only**. All products (1,423 for south Manchester) are rendered into one 1.6 MB page. Listings show name, phone, distance, badges and per-product size, suitability and PIPA links, but **no prices**. "Book Online" opens the operator's own `booking.aspx` page in a new tab with the product ID and date pre-filled and `referrer=bch` appended. Invalid, empty or past-date searches fail silently.

### Cited Findings
**Search entry (home page)** — [bouncycastlehire.co.uk](https://www.bouncycastlehire.co.uk/) (screens dir_01, dir_03)
- There are three fields: "Event Location's Postcode" (free text), "Event Date" (HTML5 `type=date`) and "Age Range" (a select with Adults / Kids / Both). The button is labelled "Search National Database".
- The button is a `javascript:__doPostBack` anchor, not a `<button>`. The page is ASP.NET WebForms with `__VIEWSTATE` and `__EVENTVALIDATION` and the header `X-Powered-By: ASP.NET`. The custom header `server: BouncyCastleNetwork.com` is also sent.
- The form labels carry Bootstrap `visible-xs visible-sm` classes, so on desktop the only cue is the placeholder text.
- The trust strip reads "Free Service · Verified Businesses · Check Live Availability · Easy Online Booking Process".
- The copy claims "over 2,000 hirers", "70,000 inflatables" and "no commission – the price you pay is the exact same as the price the company offers". It also says you can filter by suitability and "up-to-date safety test", and view reviews and distance.
- The About page instead says BCN hosts "hundreds of hirers across the world". It describes the directory as launched in 2018 as "a level playing field", and says listing requires a BCN **Mega Pack** — [About](https://www.bouncycastlehire.co.uk/about). The Register page says "Only users of the Bouncy Castle Network can be listing", gives Booking Online Ltd's company and VAT numbers, and still links to "Google Plus" — [Register](https://www.bouncycastlehire.co.uk/register).

**Search results** — test search: M14 5AA (Manchester), Sat 16 Jan 2027, Kids → `https://www.bouncycastlehire.co.uk/search?fullpostcode=18279&age=2&date=2027-01-16` (screens dir_02, dir_04)
- **Volume:** the page header shows "1,423 Matches · 18 companies". The H1 reads "Showing results near M14 5AA, Manchester, suitable for children, available on 16 January 27".
- **URL:** the postcode is turned into an internal ID (`fullpostcode=18279`; outward-code-only searches use `postcode=1524`). The date is in the URL, so the results URL can be shared.
- **Left-rail filters:** postcode, date, age as radios ("Suitable for Adults / Kids / Both"), "Search Term (eg Pirates)", "Test Status" (Do Not Filter / Has Current Test, with a note that inflatables should be tested annually to EN 14960 linking to HSE) and "Product Sizes" (Metres / Feet). Each radio fires a full-page `__doPostBack`.
- **Keyword filter:** searching "pirate" took ~8 s and returned 16 matches from 8 companies (`&keyword=pirate`; screen dir_16).
- **Ranking:** companies are listed in strictly ascending distance: 1.7, 2.5, 3, 3, 3, 3, 3.7, 3.8, 3.9, 4.2, 4.9, 4.9, 5.1, 6.3, 6.8, 6.8, 8.2 miles. There is **no sort control** (price, rating or availability) and no map.
- **Premium badge:** "PREMIUM" appears on some listings (Inflatable Heaven, King of the Castles, Bounce N Paint, Ben N Jacks) but does **not** lift them above closer non-premium firms. This is observed in the results HTML.
- **Company card fields:** logo, name (linking to the operator site with `?referrer=bch`), "Web:", "Mobile:"/"Telephone:" (tel: link), "Distance:", social or "GOOGLE" badges, a star rating linking to the Google Maps CID via "View Reviews" (on some cards), "Available Products" count, and the first two products with a "SHOW MORE" toggle.
- **Product rows:** name, floor size, height, suitability ("Children Only / Children & Adults"), sometimes a "PIPA Test – View Here" link to hub.pipa.org.uk or an operator-hosted test PDF, and a green "Book Online" button.
- **No price field.** Prices appear only where operators typed them into product names (e.g. "Ultimate Princess Party Package £285", "Toy Story Bouncy Castle Hire £79"). Only ~34 "£" occurrences appear across 1,423 products.
- **Hand-off:** "Book Online" goes to `https://<operator-domain>/booking.aspx?referrer=bch&id=<productId>&date=2027-01-16` with `target="_blank"`. Most operators use their own domain (e.g. www.king-of-the-castles.com, www.gobouncy.co.uk); some use BCN subdomains (happy-hopperz.web1.bookingonline.co.uk, ben-n-jacks-2.web1.bookingonline.co.uk). The full results HTML holds 1,423 such links.
- **Data quality:**
  - "Bouncy Castle Hire Manchester" and "Manchester Bouncy Castle Hire" share one mobile number (07428867005) and identical 91-product lists, i.e. duplicate listings.
  - Names carry stray suffixes such as "(CURRENT OWNER)".
  - Product names are keyword-stuffed or misspelt ("Generators Hire Stcokport", "Bouncy Castle Hire in Stockport").
  - Generators and hot tubs appear under a "Kids" search.

**Edge cases** (screens dir_09–dir_14)
- **Invalid postcode, empty search, past date:** an invalid postcode (ZZ99 9ZZ), an empty search, or a past date (16 Jan 2025) each post back and **return silently to the home page with no error message**. The markup has no validator controls.
  - Caveat: WebUIValidation.js failed to load here, but no validator spans exist in the HTML either.
- **Rural Highlands (IV27 4AA):** "0 Matches – No matches found – please adjust your search and try again!" There is no suggestion to widen the radius or call a hirer.
- **Belfast (BT1 1AA):** 1,381 matches, 16 companies, so NI is covered.
- **Lower-case, no-space postcode:** "m145aa" was accepted but resolved only to the outward code "M14".
- **Peak summer Saturday (17 Jul 2027):** 1,449 matches, 18 companies.

### Inferences
- Availability filtering works at the product level against each operator's live diary (the counts change by date). Price, delivery charge and deposit are all deferred to the operator site, so parents cannot compare cost in the directory despite the "perfect price" claim.
- Distance-only ranking with paid "Premium" badges that do not change order is fair to operators. But it gives parents no quality signal beyond optional Google stars, and it encourages operators to clone listings and stuff keywords to gain visibility.
- The new-tab hand-off with `referrer=bch` lets operators attribute directory traffic. But the parent leaves the directory context and lands on a different-looking site with a different checkout per operator.

### Gaps
- I could not see what `booking.aspx?...&date=` renders, i.e. whether the date is honoured and availability is shown on landing, because operator hosts are blocked.
- I could not see how the "Premium" status is earned (it may be the Mega Pack tier) or whether it affects anything beyond the badge.
- I could not confirm the search radius, i.e. whether each operator's own delivery area decides inclusion or a fixed distance cap does. The furthest result was 8.2 miles in Manchester.

## Q2. Operator booking site flow (date → availability → postcode → product → extras → basket → details → deposit/payment → terms → confirmation)

### Takeaway
**Not directly observed:** every operator booking host is blocked from this session. Evidence confirms only the entry URL pattern (`/booking.aspx?id=<product>&date=<yyyy-mm-dd>`, with an optional `referrer=bch`), the content pages pattern (`/pages/<slug>`, e.g. faqs, delivery-areas, terms, payments), and that operators set their own deposit, delivery and weather policies. The step-by-step checkout below is assembled from earlier notes and secondary sources and must be verified live.

### Cited Findings
- **Booking entry URL** (observed in directory HTML): `https://www.king-of-the-castles.com/booking.aspx?referrer=bch&id=1001&date=2027-01-16`. Product IDs are numeric per operator — [directory results](https://www.bouncycastlehire.co.uk/search?fullpostcode=18279&age=2&date=2027-01-16)
- **Older demo:** an older demo booking page also exists at `bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=244`, alongside a terms page headed "Online Payments Powered By WorldPay" — [bouncetime demo](https://bouncetime.bouncycastlenetwork.co.uk/booking.aspx?id=244) (from earlier research notes; not reachable here)
- **Pay in full / Afterpay:** one BCN-hosted operator offers "Pay Full Balance" and Afterpay — [Ireland Bouncy Castles payments](https://redesign-ireland-bouncy-castles.web1.bookingonline.co.uk/pages/payments) (earlier notes, via search snippet)
- **Delivery areas:** operator pages list towns covered and tell customers whose postcode is missing to call — [Bounce 4 Fun delivery areas](https://bounce-4-fun.web1.bookingonline.co.uk/pages/delivery-areas) (earlier notes)
- **Deposits vary by operator:** a minimum £30 non-refundable but transferable deposit, a fixed £50, 25%, or 50% — [Party Pronto FAQ, among search results](https://party-pronto-ltd.web1.bookingonline.co.uk/pages/faq) (search summary; not every site in that result set is confirmed as BCN)
- **Weather and cancellation terms differ by operator:** 4FUN keeps deposits; Fun 4 U refunds if cancelled by 8pm the day before; Wallington gives a 12-month credit note; Beyond Bounce honours all bookings — [4FUN T&Cs](https://4fun-group-oxford.web1.bookingonline.co.uk/pages/terms-and-conditions), [Fun 4 U FAQ](https://fun-4-u-bouncy-castles.web1.bookingonline.co.uk/pages/frequently-asked-bouncy-castle-hire-questions), [Wallington T&Cs](https://wallington-bouncy-castles.web1.bookingonline.co.uk/pages/terms-and-conditions), [Beyond Bounce terms](https://beyond-bounce-redesign.web1.bookingonline.co.uk/pages/terms) (earlier notes)
- **Gateways:** BCN's marketing names online payments, bundles, SMS and email confirmations and route or driver tools; payments run through the operator's own Worldpay, PayPal or Square account — [BCN home](https://www.bouncycastlenetwork.co.uk/), [BCN terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions)
- **Marketing site:** the BCN marketing site (www.bouncycastlenetwork.co.uk, served identically on .com and bookingonline.co.uk) now carries US-oriented copy: "$99 per month", a +1 786 phone number, "Bounce House Rental Systems", and "Choose from over 40 stunning template designs". It describes a "Live Reservation System", "booking confirmation system" and "Built-in SEO tools" — [Premium Pack page](https://www.bouncycastlenetwork.co.uk/packages/premium-pack), [booking & diary systems](https://www.bouncycastlenetwork.co.uk/booking-and-diary-systems)
- **Comparator UK flows** (not BCN), for context:
  - Some UK hire sites add the delivery fee automatically once a postcode is entered and ask unlisted postcodes to phone — [Bounce Back Castles delivery areas](https://www.bouncebackcastles.co.uk/pages/delivery-areas) (search summary; its `/pages/` URL pattern resembles BCN, but this is unconfirmed).
  - Other UK hire sites show a "Booking Summary" in which the delivery charge stays £0.00 until a valid postcode is entered — [Canterbury Bouncy Castle Hire](https://www.canterburybouncycastlehire.co.uk/bookings.php) (search summary; different platform)

### Inferences
- **Probable BCN sequence (unverified):** land on `booking.aspx` for a product with the date pre-filled → check availability for the date → enter postcode / select delivery area (zone-based, with a "call us" fallback) → optional extras or bundles → customer details (name, email, phone, event address) → choose deposit or full payment → accept the operator's terms → pay via the operator's Worldpay, PayPal or Square → email (and possibly SMS) confirmation.
- Because deposit, weather and delivery rules are free-text operator policies rather than structured platform fields, the parent sees different rules on each site. The directory cannot show or compare them.

### Gaps (hostnames to allow for a live walkthrough)
To observe the real checkout, allow the following, starting with three operators that appeared in the live Manchester results and the BCN asset CDN:
1. www.king-of-the-castles.com (250 products, Premium, Google reviews)
2. www.bouncenpaint.co.uk (Premium)
3. www.gobouncy.co.uk
4. www.born2bounce.co.uk
5. www.adsbouncycastles.co.uk
6. www.jollyjumpingcastles.com
7. www.inflatable-heaven.co.uk
8. happy-hopperz.web1.bookingonline.co.uk and ben-n-jacks-2.web1.bookingonline.co.uk (BCN subdomain style)
9. bouncetime.bouncycastlenetwork.co.uk (demo) and themes-us.bookingonline.co.uk (theme gallery)
10. Supporting hosts: bouncycastlenetwork-res.cloudinary.com and files.bookingonline.co.uk (assets), bcnwebsites.co.uk, plus the operators' payment hosts (Worldpay / PayPal / Square), which only need to be observed to the redirect, never submitted.

With those allowed, these remain unknown:
- whether the postcode check is automated pricing or zone selection
- what basket UI there is for multiple items and bundles
- whether terms acceptance is a checkbox or a signature
- whether the deposit is configurable and shown up front
- whether guest checkout or an account is required
- how many steps and fields there are
- what the confirmation screen and email look like

## Q3. Technical audit (speed, weight, mobile, SEO, accessibility, trust, consent, stack)

### Takeaway
The directory is a 2018-era ASP.NET WebForms / Bootstrap 3 / jQuery 1.12 site. Its main problems:
- **Speed:** slow server responses (~5 s time-to-first-byte on the home page) and a 1.6 MB, 22,000-element results page with 1,441 images that have no alt text.
- **SEO:** no meta descriptions, canonicals, robots.txt, sitemap or structured data.
- **Accessibility:** desktop forms that rely on placeholders, and silent validation.
- **Analytics and consent:** a defunct Universal Analytics tag and no consent banner.

The BCN marketing site is faster. It has Organization schema, but it leaks server version details and loads ad and pixel trackers with no visible cookie consent.

### Cited Findings
**Performance** (Playwright, 16 Dec 2026; blocked third-party hosts excluded, so real-world weights would be higher)

| Page | Device | TTFB | FCP | LCP | CLS | Transfer (allowed hosts) | DOM elements | HTML size |
|---|---|---|---|---|---|---|---|---|
| Directory home | iPhone 13 | 5.06 s | 6.0 s | 6.8 s | 0 | 489 kB / 15 req | 169 | 14.6 kB |
| Directory home | Desktop | 4.69 s | 5.6 s | 6.0 s | 0.007 | 480 kB | 169 | 14.6 kB |
| Directory results (M14, 1,423 products) | iPhone 13 | 0.98 s | 1.37 s | 1.44 s | 0 | 322 kB | **22,321** | **1.60 MB** |
| Directory results | Desktop | 6.03 s | 6.5 s | 6.9 s | 0.068 | 327 kB | 22,321 | 1.60 MB |
| Directory About | Desktop | 4.76 s | 5.1 s | 5.1 s | 0.03 | 163 kB | 108 | 9 kB |
| pay.bookingonline.co.uk (mirror) | Desktop | 0.64 s | 1.3 s | 2.1 s | 0.002 | 480 kB | 169 | 14.6 kB |
| BCN marketing home | Desktop | 0.49 s | 1.9 s | 2.1 s | 0.026 | 791 kB / 35 req | 459 | 45 kB |
| BCN marketing home | iPhone 13 | 0.21 s | 0.75 s | 1.47 s | 0 | 774 kB | 459 | 45 kB |

— measured on [directory](https://www.bouncycastlehire.co.uk/), [results](https://www.bouncycastlehire.co.uk/search?fullpostcode=18279&age=2&date=2027-01-16), [pay mirror](https://pay.bookingonline.co.uk/) and [BCN](https://www.bouncycastlenetwork.co.uk/).

- **Server time on the directory:** the response header `time-0-request: 0003.685` shows ~3.7 s of server time on the home page. A curl of the home page took 5.15 s end to end, against 0.63 s for the BCN site. The same app on the pay.bookingonline.co.uk mirror responded in 0.64 s, so the slowness is host or caching specific.
- **Search postback:** 4–8 s from click to results; keyword filter ~8 s.
- **Results payload:** all 1,423 products, including the hidden "SHOW MORE" ones, ship in one HTML document. Images use jQuery "unveil" lazy-loading with a `/Common/loading.png` placeholder and no native `loading="lazy"`. If jQuery from the Cloudinary CDN fails, no product image ever loads (observed here). `__VIEWSTATE` is small (840 chars).

**Mobile** (screens dir_03, dir_04)
- Viewport meta is present, with no horizontal overflow at 390 px.
- On the results page the filter panel comes first:
  - the first company card starts ~1,539 px down (≈2.3 screens)
  - the first "Book Online" button is ~2,469 px down (≈3.7 screens)
  - the whole page is **29,214 px** tall (≈44 screens)
- The "Available Products" count button is hidden below the `lg` breakpoint.
- 65–70 links or buttons are smaller than 24 px.
- The date field uses the native date input, which displays in the device's locale format.

**SEO**
- No page tested on either site has a `meta description` or a `rel=canonical`.
- Results pages have the generic title "Search Site Products".
- The directory has no `og:title`, only `og:image`.
- robots.txt and sitemap.xml on the directory 301-redirect to the home page, so neither exists. On the BCN site, robots.txt returns an ASP.NET "resource cannot be found" page and sitemap.xml returns HTTP 500.
- The directory has **no structured data** (no LocalBusiness, Product or Offer). The BCN marketing site has only an `Organization` JSON-LD block.
- The results page is crawlable by URL but has no unique content per town, and there are no town landing pages.

**Accessibility**
- Results page: **1,441 of 1,442 `<img>` have no alt attribute**, covering operator logos and product photos.
- The home search form's `<label>`s are hidden on desktop (`visible-xs visible-sm`), leaving placeholder-only cues.
- The search action is an `<a href="javascript:__doPostBack…">`.
- Filter radios auto-submit on click, which triggers a full reload and loses focus.
- Invalid, empty or past input gives no error message (see Q1).
- The marketing site's `<html>` has no `lang` attribute; the directory sets `lang="en"`.
- Contrast was not measured.

**Security / HTTPS / headers**
- Both sites are HTTPS-only.
- The directory sends HSTS with `max-age=63072000; includeSubDomains; preload`, plus X-Frame-Options SAMEORIGIN, nosniff, a legacy X-XSS-Protection header and a permissive CSP (`'unsafe-inline' 'unsafe-eval'` for scripts).
- The BCN marketing site discloses `Server: Microsoft-IIS/10.0`, `X-AspNetMvc-Version: 5.2`, `X-AspNet-Version: 4.0.30319` and `X-Powered-By: ASP.NET`.
- Its default ASP.NET error page prints "Microsoft .NET Framework Version:4.0.30319; ASP.NET Version:4.8.4813.0".
- It sets an `ASP.NET_SessionId` cookie (HttpOnly, SameSite=Lax).

**Tech stack**
- **Directory:** ASP.NET WebForms (ScriptManager, UpdatePanels, `__doPostBack`), Microsoft Ajax from ajax.aspnetcdn.com, Bootstrap 3.3.7, jQuery 1.12.4 served from bouncycastlenetwork-res.cloudinary.com, Cloudinary for product images (`g_auto,f_auto,q_auto`), and a stylesheet versioned `?20180316`.
- **BCN marketing site:** ASP.NET MVC 5.2 on IIS 10, Bootstrap 5.0.0-beta3, mmenu, slick, animate.css, a "bookingonline-ui-kit" on files.bookingonline.co.uk, and Calendly for sales calls.
- **Earlier notes:** these associate the operator platform with `booking.aspx` and Azure-named hosts — [earlier report](/home/user/event-leads/reports/Bouncy%20Castle%20Network%20research.md).

**Analytics, consent and trust**
- The directory loads `gtag.js?id=UA-35280063-1`, a Universal Analytics property, with `anonymize_ip`. Google stopped processing standard UA data in July 2023 (background knowledge — [Google](https://support.google.com/analytics/answer/11583528)), so the tag is probably dead weight that still sets cookies without consent.
- The BCN marketing site requests Google Analytics, Google Ads (googleadservices.com), the Facebook pixel (connect.facebook.net) and a "fomo" social-proof widget (fomo.myadacademy.com).
- **No cookie banner or "cookie" text was found** on either site. The ICO's PECR guidance requires consent before non-essential cookies are set (background — [ICO cookies guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/)). Caveat: a banner served from a blocked host would not have appeared.
- **Trust signals on the directory:** "Verified Businesses" claim, optional Google star ratings, per-product PIPA test links, an EN 14960 explainer, company number and VAT number on the Register page, and the statement "no commission".
- **Trust weaknesses:**
  - The hirer count is inconsistent ("over 2,000" vs "hundreds").
  - There is a dead Google+ link.
  - Duplicate listings for the same operator.
  - The BCN marketing site's .co.uk domain shows US pricing and a US phone number while the directory shows a UK 01706 number.

### Inferences
- The ~5 s directory TTFB alone would fail Google's "good" LCP threshold (2.5 s) on most mobile connections, and the 1.6 MB, 22k-node results document will be slow on mid-range phones. Paginating, or serving results as JSON with lazy loading, would fix both.
- The lack of descriptions, canonicals, schema, sitemaps and town pages means the directory is unlikely to rank for "bouncy castle hire <town>" searches, so operators depend on their own BCN sites for SEO. I did not audit those sites.
- Exposed version headers and default error pages, and a dead analytics tag, suggest low maintenance on the consumer-facing directory.

### Gaps
- No Lighthouse or field CrUX data; the figures above are single lab runs from a proxy-restricted cloud container.
- Operator sites, where the real checkout lives, could not be audited for speed, schema, accessibility or consent.
- Contrast ratios were not measured.
- Real-world image weight is unknown because Cloudinary was blocked.

## Q4. UX friction points and how a better system could fix them

### Takeaway
The biggest problems are, in order:
1. no prices or delivery cost at the comparison stage
2. a slow, single-page result dump sorted only by distance
3. a hand-off into 18 differently styled checkouts with different deposit, weather and terms rules
4. silent search failures
5. weak mobile ergonomics, accessibility and SEO

Each has a clear fix in a modern, UK-first system.

### Cited Findings (friction → observed evidence → fix)
1. **No price in results.** Prices appear only in some product names (~34 "£" across 1,423 products) — [results](https://www.bouncycastlehire.co.uk/search?fullpostcode=18279&age=2&date=2027-01-16). **Fix:** structured price, a "from" price and a delivery quote for the searched postcode on every card, with a price sort and filter.
2. **Distance-only ranking, no sort, no map** — [results](https://www.bouncycastlehire.co.uk/search?fullpostcode=18279&age=2&date=2027-01-16). **Fix:** sorting by price, rating and distance; a map view; and a product-category facet (castle, combi, assault course, soft play) instead of a keyword box.
3. **1.6 MB / 22k-element / ~44-screen mobile results page; first "Book" button ~3.7 screens down** (Playwright measurement above). **Fix:** paginated or infinite results grouped by product rather than by company, filters in a bottom sheet on mobile, and results above the fold.
4. **Silent failure on invalid, empty or past postcode or date** (screens dir_09, dir_10, dir_13). **Fix:** inline validation with a postcodes.io-style lookup, a date picker that blocks past dates, and clear error text.
5. **Dead end for rural areas** ("No matches found", IV27; screen dir_11). **Fix:** offer the nearest hirers with a delivery surcharge, an option to widen the radius, or a "request a quote" lead form.
6. **Full-page postback on every filter click, ~4–8 s each** (keyword filter ~8 s). **Fix:** client-side filtering on a JSON API with instant updates.
7. **Hand-off opens a new tab to a different site and checkout per operator; deposit, weather and delivery policies are free text and vary widely** — [4FUN](https://4fun-group-oxford.web1.bookingonline.co.uk/pages/terms-and-conditions), [Fun 4 U](https://fun-4-u-bouncy-castles.web1.bookingonline.co.uk/pages/frequently-asked-bouncy-castle-hire-questions), [Wallington](https://wallington-bouncy-castles.web1.bookingonline.co.uk/pages/terms-and-conditions). **Fix:** structured policy fields (deposit %, balance due date, weather policy, cancellation window) shown as badges in the search results and in a consistent checkout, ideally a unified basket.
8. **Delivery check is a "call us if your postcode isn't listed" zone list** — [Bounce 4 Fun](https://bounce-4-fun.web1.bookingonline.co.uk/pages/delivery-areas). **Fix:** automatic postcode-to-distance or zone pricing at the first step, carried through from the directory search.
9. **Weak quality signals:** optional Google stars only, duplicate listings, keyword-stuffed names (observed). **Fix:** verified post-hire reviews, de-duplication by operator, product-name moderation, and safety badges that require a valid PIPA tag.
10. **Accessibility:** 1,441 images with no alt text, placeholder-only labels on desktop, JS-link buttons (observed). **Fix:** WCAG 2.2 AA components, alt text drawn from product names, real `<button>`s, and visible labels.
11. **SEO:** no meta descriptions, canonicals, sitemap or schema (observed). **Fix:** town and category landing pages with LocalBusiness, Product and Offer schema, a sitemap and server-rendered fast pages.
12. **Consent and trust:** no cookie banner while UA, Ads and Facebook tags load, a dead Google+ link, inconsistent claims (observed). **Fix:** a PECR-compliant consent manager, current analytics (GA4 or privacy-first), consistent UK contact and claims.
13. **Payment options on operator sites depend on each operator's gateway** (Worldpay, PayPal, Square; Afterpay on one site), and Apple Pay and Google Pay are not confirmed — [BCN terms](https://www.bouncycastlenetwork.co.uk/our-terms-and-conditions), [Ireland Bouncy Castles](https://redesign-ireland-bouncy-castles.web1.bookingonline.co.uk/pages/payments). **Fix:** Stripe-style deposit plus automatic balance collection, wallets, and clear refund handling for weather cancellations.

### Inferences
- A competitor could win parents by doing what the directory promises but does not deliver: showing a **like-for-like total price** (hire + delivery + deposit due today) for the parent's postcode and date, across operators, in a fast mobile list.
- Fixes 7 and 8 need structured operator data, which also benefits the operator back office (routing, balances).

### Gaps
- Friction inside the operator checkout cannot be verified until the operator hosts listed in Q2 are reachable: step count, required fields, account versus guest checkout, how terms are accepted, and deposit display.
- I found no published conversion or abandonment data for BCN sites.
