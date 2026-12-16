import { formatGBP } from "@/lib/money";
import { loadBusiness } from "@/lib/tenant";

// Hire terms built from the hire company's settings, so the wording always matches what the system does.
// This is a starting template, not legal advice: get it checked before real use.
export default async function TermsPage({ params }: { params: Promise<{ business: string }> }) {
  const s = loadBusiness((await params).business);
  const weather =
    s.weather_policy === "full_refund"
      ? "you get a full refund, including your deposit"
      : s.weather_policy === "credit_or_refund"
        ? "you choose either a full refund or a free move to another date"
        : "you get a credit for another date within 12 months";

  return (
    <article className="card" style={{ maxWidth: 760, margin: "1rem auto" }}>
      <h1>Hire terms</h1>
      <p className="notice notice-warn">Template wording for testing. Have it checked by a solicitor before taking real bookings.</p>

      <h2>Price and payment</h2>
      <p>
        The price shown when you book includes delivery, setup and collection{s.vat_registered ? ", and VAT" : ""}. We never
        add card fees or extras at checkout. You pay a deposit of {s.deposit_percent}% (at least{" "}
        {formatGBP(s.deposit_min_pence)}) when you book. We take the balance from the same card{" "}
        {s.balance_due_days_before} days before your party. If your bank asks you to confirm, we&apos;ll send you a link.
      </p>

      <h2>If you cancel</h2>
      <p>
        Cancel more than {s.cancellation_free_days} days before your party and we refund everything. Cancel later than that
        and we keep {s.cancellation_fee_percent}% of the total, because we will usually have turned other bookings away.
      </p>

      <h2>Bad weather</h2>
      <p>
        Inflatables can&apos;t be used safely in strong winds. We follow the HSE guidance: no use in winds above{" "}
        {s.max_wind_mph} mph, or lower if the manufacturer says so. If we cancel because of the weather, {weather}.
      </p>

      <h2>Safety on the day</h2>
      <ul>
        <li>An adult must supervise the inflatable at all times while it is in use.</li>
        <li>Follow the user limits and age range shown on the safety sign.</li>
        <li>Stop using it and let us know if the wind picks up or anything looks wrong.</li>
        <li>No shoes, food, drink, sharp objects or face paint on the inflatable.</li>
      </ul>

      <h2>Your information</h2>
      <p>
        We use your details to deliver your booking and contact you about it. We only send offers if you ticked the box, and
        you can stop them at any time.
      </p>
    </article>
  );
}
