"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createBusinessAction, type CreateState } from "./actions";

export function CreateBusinessForm() {
  const [state, action, pending] = useActionState<CreateState, FormData>(createBusinessAction, {});
  return (
    <form action={action} className="card">
      <h2 style={{ marginTop: 0 }}>Add a hire company</h2>
      <div className="grid">
        <div className="field"><label htmlFor="name">Company name</label><input id="name" name="name" type="text" required /></div>
        <div className="field">
          <label htmlFor="slug">Web address <span className="hint">(e.g. cream-castles)</span></label>
          <input id="slug" name="slug" type="text" pattern="[a-z0-9-]+" required />
        </div>
        <div className="field"><label htmlFor="email">Bookings email</label><input id="email" name="email" type="email" /></div>
        <div className="field"><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" /></div>
        <div className="field">
          <label htmlFor="password">Their admin password <span className="hint">(10+ characters; they can change it)</span></label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
        </div>
      </div>
      <label className="check"><input type="checkbox" name="demo_data" /> Start with demo inflatables and delivery areas</label>
      {state.error && <p className="notice notice-error" role="alert">{state.error}</p>}
      {state.created && (
        <p className="notice notice-ok" role="status">
          Created. Their site is <Link href={`/${state.created}`}>/{state.created}</Link> and their admin is{" "}
          <Link href={`/${state.created}/admin`}>/{state.created}/admin</Link>.
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add company"}</button>
    </form>
  );
}
