"use client";

import Link from "next/link";
import { use, useActionState } from "react";
import { requestResetAction, type ResetState } from "../actions";

export default function ForgotPage({ params }: { params: Promise<{ business: string }> }) {
  const { business } = use(params);
  const [state, action, pending] = useActionState<ResetState, FormData>(requestResetAction, {});
  return (
    <form action={action} className="card" style={{ maxWidth: 460, margin: "2rem auto" }}>
      <h1>Forgotten your password?</h1>
      <input type="hidden" name="business" value={business} />
      {state.sent ? (
        <p className="notice notice-ok" role="status">
          If this company has a bookings email address set up, we&apos;ve sent a reset link to it. The link works for one hour.
        </p>
      ) : (
        <>
          <p>We&apos;ll email a reset link to your company&apos;s bookings email address.</p>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </button>
        </>
      )}
      <p style={{ marginTop: "1rem" }}>
        <Link href={`/${business}/admin/login`}>Back to login</Link>
      </p>
    </form>
  );
}
