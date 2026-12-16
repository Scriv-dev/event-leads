import { AdminNav } from "@/components/AdminNav";
import { HelpForm } from "@/components/HelpForm";
import { getDb } from "@/lib/db";
import { aiEnabled, listSupport } from "@/lib/support";
import { requireAdmin } from "@/lib/tenant";

const WHO = { company: "You", ai: "Assistant (AI)", owner: process.env.PLATFORM_OWNER_NAME || "Our team" };

export default async function HelpPage({ params }: { params: Promise<{ business: string }> }) {
  const business = await requireAdmin((await params).business);
  const messages = listSupport(getDb(), business.id);
  return (
    <>
      <AdminNav slug={business.slug} current="/help" />
      <h1>Help</h1>
      <p className="hint">
        {aiEnabled()
          ? "Our AI assistant answers straight away. Anything about a booking or money goes to a person on our team immediately."
          : "Send us a message and a person on our team will get back to you."}
      </p>
      {messages.length === 0 && <p>No messages yet. Ask anything about using the booking system.</p>}
      <div className="support-thread">
        {messages.map((m) => (
          <div key={m.id} className={`card support-msg support-${m.sender}`}>
            <p className="hint" style={{ margin: 0 }}>
              <strong>{WHO[m.sender]}</strong> · {new Date(m.created_at).toLocaleString("en-GB")}
              {m.flagged === 1 && (
                <> · <span className="badge badge-warn">{m.resolved_at ? "answered by our team" : "sent to our team"}</span></>
              )}
            </p>
            <p style={{ whiteSpace: "pre-wrap", margin: "0.4rem 0 0" }}>{m.body}</p>
          </div>
        ))}
      </div>
      <HelpForm slug={business.slug} />
    </>
  );
}
