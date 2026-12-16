import Link from "next/link";
import { getDb } from "@/lib/db";
import { emailEnabled, listMessages, smsEnabled } from "@/lib/notify";

const KIND: Record<string, string> = {
  confirmation: "Booking confirmation",
  new_booking_alert: "New booking alert (to you)",
  reminder: "Party reminder",
  balance_paid: "Balance paid receipt",
  balance_link: "Balance: customer must confirm",
};

export default function MessagesPage() {
  const messages = listMessages(getDb());
  return (
    <>
      <nav className="admin-nav">
        <Link href="/admin">Diary</Link>
        <Link href="/admin/setup">Products, areas and settings</Link>
        <strong>Emails and texts</strong>
      </nav>
      <h1>Emails and texts</h1>
      {(!emailEnabled() || !smsEnabled()) && (
        <p className="notice notice-warn">
          Test mode for {[!emailEnabled() && "emails", !smsEnabled() && "texts"].filter(Boolean).join(" and ")}: messages are
          saved here but not sent. Add Resend (email) or Twilio (texts) keys to send them for real.
        </p>
      )}
      {messages.length === 0 && <p>No messages yet.</p>}
      {messages.map((m) => (
        <details key={m.id} className="card" style={{ marginBottom: "0.6rem" }}>
          <summary>
            <span className={`badge ${m.status === "sent" ? "badge-ok" : m.status === "failed" ? "badge-error" : "badge-warn"}`}>
              {m.status === "test" ? "not sent (test)" : m.status}
            </span>{" "}
            {m.channel === "sms" ? "Text" : "Email"} · {KIND[m.kind] ?? m.kind} · to {m.recipient}
            {m.booking_ref && <> · ref {m.booking_ref}</>}
            <span className="hint"> · {new Date(m.created_at).toLocaleString("en-GB")}</span>
          </summary>
          {m.subject && <p><strong>{m.subject}</strong></p>}
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{m.body}</pre>
          {m.error && <p className="notice notice-error">{m.error}</p>}
        </details>
      ))}
    </>
  );
}
