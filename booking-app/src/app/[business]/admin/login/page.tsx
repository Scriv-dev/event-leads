"use client";

import Link from "next/link";
import { use, useActionState } from "react";
import { loginAction, type LoginState } from "../actions";

export default function LoginPage({ params }: { params: Promise<{ business: string }> }) {
  const { business } = use(params);
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="card" style={{ maxWidth: 420, margin: "2rem auto" }}>
      <h1>Admin login</h1>
      <input type="hidden" name="business" value={business} />
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
      </div>
      {state.error && (
        <p className="notice notice-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Checking…" : "Log in"}
      </button>
      <p style={{ marginTop: "1rem" }}>
        <Link href={`/${business}/admin/forgot`}>Forgotten your password?</Link>
      </p>
    </form>
  );
}
