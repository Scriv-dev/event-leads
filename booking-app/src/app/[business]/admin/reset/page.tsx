"use client";

import { use, useActionState } from "react";
import { completeResetAction, type ResetState } from "../actions";

export default function ResetPage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { business } = use(params);
  const { token = "" } = use(searchParams);
  const [state, action, pending] = useActionState<ResetState, FormData>(completeResetAction, {});
  return (
    <form action={action} className="card" style={{ maxWidth: 460, margin: "2rem auto" }}>
      <h1>Choose a new password</h1>
      <input type="hidden" name="business" value={business} />
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="password">New password <span className="hint">(at least 10 characters)</span></label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      <div className="field">
        <label htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      {state.error && (
        <p className="notice notice-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
      <p className="hint">This logs you out on every other device.</p>
    </form>
  );
}
