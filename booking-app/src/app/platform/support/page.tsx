import Link from "next/link";
import { getDb } from "@/lib/db";
import { listBusinesses } from "@/lib/store";
import { aiEnabled, listOpenFlags, listSupport } from "@/lib/support";
import { ownerReplyAction } from "../actions";

const WHO = { company: "Company", ai: "AI", owner: "You" };
const ALERT: Record<string, string> = { sent: "alert sent", test: "alert not sent (test mode)", failed: "alert failed", none: "no alert address set" };

export default function SupportPage() {
  const db = getDb();
  const open = listOpenFlags(db);
  const threads = listBusinesses(db)
    .map((b) => ({ b, messages: listSupport(db, b.id, 20) }))
    .filter((t) => t.messages.length > 0)
    .sort((x, y) => y.messages[y.messages.length - 1].id - x.messages[x.messages.length - 1].id);
  const openIds = new Set(open.map((m) => m.business_id));
  return (
    <main className="container">
      <p><Link href="/platform">← Hire companies</Link></p>
      <h1>Support</h1>
      {!aiEnabled() && <p className="notice notice-warn">The AI assistant is off (no ANTHROPIC_API_KEY), so every message is sent to you.</p>}
      {!process.env.PLATFORM_ALERT_EMAIL && !process.env.PLATFORM_ALERT_PHONE && (
        <p className="notice notice-warn">Set PLATFORM_ALERT_EMAIL and/or PLATFORM_ALERT_PHONE to be emailed or texted when something needs you.</p>
      )}
      <h2>Needs you ({open.length})</h2>
      {open.length === 0 && <p>Nothing waiting.</p>}
      {open.map((m) => (
        <div key={m.id} className="card" style={{ marginBottom: "0.6rem" }}>
          <p style={{ margin: 0 }}>
            <span className="badge badge-warn">{m.topic ?? "other"}</span> <strong>{m.business_name}</strong>: {m.summary}
            <span className="hint"> · {new Date(m.created_at).toLocaleString("en-GB")} · {ALERT[m.alert_status ?? "none"] ?? m.alert_status}</span>
          </p>
          <p style={{ whiteSpace: "pre-wrap", margin: "0.4rem 0 0" }}>“{m.body}”</p>
        </div>
      ))}
      <h2>Conversations</h2>
      {threads.length === 0 && <p>No help messages yet.</p>}
      {threads.map(({ b, messages }) => (
        <details key={b.id} className="card" style={{ marginBottom: "0.6rem" }} open={openIds.has(b.id)}>
          <summary>
            <strong>{b.business_name}</strong> {openIds.has(b.id) && <span className="badge badge-warn">needs you</span>}
            <span className="hint"> · {messages.length} recent messages</span>
          </summary>
          <div className="support-thread">
            {messages.map((m) => (
              <div key={m.id} className={`support-msg support-${m.sender === "company" ? "owner" : m.sender}`} style={{ padding: "0.3rem 0" }}>
                <span className="hint"><strong>{WHO[m.sender]}</strong> · {new Date(m.created_at).toLocaleString("en-GB")}</span>
                <p style={{ whiteSpace: "pre-wrap", margin: "0.2rem 0 0" }}>{m.body}</p>
              </div>
            ))}
          </div>
          <form action={ownerReplyAction} style={{ marginTop: "0.8rem" }}>
            <input type="hidden" name="business_id" value={b.id} />
            <textarea name="message" rows={3} required maxLength={2000} style={{ width: "100%" }} placeholder={`Reply to ${b.business_name}`} />
            <button className="btn btn-small" type="submit">Send reply</button>
          </form>
        </details>
      ))}
    </main>
  );
}
