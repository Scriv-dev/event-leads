import { AdminNav } from "@/components/AdminNav";
import { formatGBP } from "@/lib/money";
import { connectStatus, type ConnectStatus, stripeEnabled } from "@/lib/stripe";
import { requireAdmin } from "@/lib/tenant";
import { connectStripeAction } from "../actions";

export default async function PaymentsPage({ params }: { params: Promise<{ business: string }> }) {
  const business = await requireAdmin((await params).business);
  let status: ConnectStatus | null = null;
  let problem = "";
  if (stripeEnabled()) {
    try {
      status = await connectStatus(business);
    } catch {
      problem = "We couldn't reach Stripe just now. Try again in a minute.";
    }
  }
  const fee = parseInt(process.env.PLATFORM_FEE_PENCE || "0", 10);

  return (
    <>
      <AdminNav slug={business.slug} current="/payments" />
      <h1>Card payments</h1>
      <p>
        Customers pay by card through Stripe. The money goes straight into <strong>your own Stripe account</strong> and
        then to your bank. We never hold it.
        {fee > 0 && <> A platform fee of {formatGBP(fee)} per booking is taken from each deposit.</>}
      </p>

      {!stripeEnabled() && (
        <p className="notice notice-warn">Payments are in test mode on this system: Stripe isn&apos;t connected yet, so no money moves.</p>
      )}
      {problem && <p className="notice notice-error">{problem}</p>}

      {status && !status.connected && (
        <form action={connectStripeAction} className="card">
          <input type="hidden" name="business" value={business.slug} />
          <h2 style={{ marginTop: 0 }}>Connect your Stripe account</h2>
          <p>
            Stripe will ask for your business details and bank account. It takes about 5 minutes. If you already use Stripe,
            you can log in to your existing account.
          </p>
          <button className="btn" type="submit">Connect with Stripe</button>
        </form>
      )}

      {status && status.connected && (
        <div className="card">
          {status.ready ? (
            <p className="notice notice-ok">Connected and ready to take payments ({status.accountId}).</p>
          ) : (
            <>
              <p className="notice notice-warn">
                {status.detailsSubmitted
                  ? "Stripe is checking your details. Payments will switch on once they're done."
                  : "Your Stripe sign-up isn't finished yet."}
              </p>
              <form action={connectStripeAction}>
                <input type="hidden" name="business" value={business.slug} />
                <button className="btn" type="submit">Continue Stripe sign-up</button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
