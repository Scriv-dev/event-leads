"use client";

import { useActionState, useEffect, useRef } from "react";
import { askHelpAction, type HelpState } from "@/app/[business]/admin/actions";

export function HelpForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<HelpState, FormData>(askHelpAction, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.sentAt) form.current?.reset();
  }, [state.sentAt]);
  return (
    <form ref={form} action={action} className="card" style={{ marginTop: "1rem" }}>
      <input type="hidden" name="business" value={slug} />
      <label htmlFor="message"><strong>Ask a question</strong></label>
      <textarea id="message" name="message" rows={3} maxLength={2000} required style={{ width: "100%", marginTop: "0.4rem" }}
        placeholder="e.g. How do I add a new castle? or A customer says they were charged twice" />
      {state.error && <p className="notice notice-error" role="alert">{state.error}</p>}
      {state.flagged && !pending && (
        <p className="notice notice-ok" role="status">This is about a booking or money, so a person on our team has been alerted.</p>
      )}
      <button className="btn" type="submit" disabled={pending} style={{ marginTop: "0.5rem" }}>
        {pending ? "Thinking…" : "Send"}
      </button>
    </form>
  );
}
