import { beforeEach, describe, expect, it, vi } from "vitest";
import { openDb, seedDemoBusiness, type DB } from "@/lib/db";
import { getBusiness } from "@/lib/store";
import { askSupport, listOpenFlags, listSupport, ownerReply, systemPrompt, type AiAnswer, type Answerer } from "@/lib/support";

let db: DB;
let a: number;
let b: number;

const answer = (over: Partial<AiAnswer> = {}): Answerer =>
  vi.fn(async () => ({ reply: "Go to Products, areas and settings.", needs_owner: false, topic: "how_to" as const, summary: "", ...over }));

beforeEach(() => {
  db = openDb(":memory:", { seedDemo: false });
  a = seedDemoBusiness(db, "alpha", "Alpha Castles", "alpha-password");
  b = seedDemoBusiness(db, "bravo", "Bravo Bouncers", "bravo-password");
  delete process.env.PLATFORM_ALERT_EMAIL;
  delete process.env.PLATFORM_ALERT_PHONE;
});

describe("help chat", () => {
  it("answers how-to questions without bothering the owner", async () => {
    const ai = answer();
    const r = await askSupport(db, getBusiness(db, a)!, "How do I add a new castle?", ai);
    expect(r.flagged).toBe(false);
    const thread = listSupport(db, a);
    expect(thread.map((m) => m.sender)).toEqual(["company", "ai"]);
    expect(thread[1].body).toContain("Products, areas and settings");
    expect(listOpenFlags(db)).toHaveLength(0);
  });

  it("flags anything the AI says needs a person, and alerts the owner", async () => {
    process.env.PLATFORM_ALERT_EMAIL = "owner@example.com";
    const ai = answer({ reply: "I've let the team know.", needs_owner: true, topic: "booking", summary: "Customer wants to move a booking." });
    const r = await askSupport(db, getBusiness(db, a)!, "A customer wants to move their party to Sunday", ai);
    expect(r.flagged).toBe(true);
    const [flag] = listOpenFlags(db);
    expect(flag.business_name).toBe("Alpha Castles");
    expect(flag.summary).toBe("Customer wants to move a booking.");
    expect(flag.alert_status).toBe("test"); // no Resend key here, so it's recorded but not sent
  });

  it("always flags money questions, even if the AI thinks it can handle them", async () => {
    const ai = answer({ reply: "Refunds are done in Stripe.", topic: "how_to" });
    const r = await askSupport(db, getBusiness(db, a)!, "How do I refund a deposit?", ai);
    expect(r.flagged).toBe(true);
    expect(listOpenFlags(db)[0].topic).toBe("money");
    expect(listSupport(db, a)[1].body).toMatch(/let .* know/);
  });

  it("sends everything to the owner when the AI is off or fails", async () => {
    expect((await askSupport(db, getBusiness(db, a)!, "Hello?", null)).flagged).toBe(true);
    const broken: Answerer = async () => {
      throw new Error("network down");
    };
    expect((await askSupport(db, getBusiness(db, b)!, "How do I add a zone?", broken)).flagged).toBe(true);
    expect(listOpenFlags(db)).toHaveLength(2);
  });

  it("keeps each company's conversation separate and gives the AI only that company's setup", async () => {
    const ai = answer();
    await askSupport(db, getBusiness(db, a)!, "Question from Alpha", ai);
    await askSupport(db, getBusiness(db, b)!, "Question from Bravo", ai);
    expect(listSupport(db, a).map((m) => m.body)).not.toContain("Question from Bravo");
    const [system, history] = (ai as ReturnType<typeof vi.fn>).mock.calls[1];
    expect(system).toContain("Bravo Bouncers");
    expect(system).not.toContain("Alpha Castles");
    expect(JSON.stringify(history)).not.toContain("Alpha");
  });

  it("clears the flag when the owner replies, and the AI sees the reply next time", async () => {
    await askSupport(db, getBusiness(db, a)!, "I was charged twice", answer());
    expect(ownerReply(db, a, "Sorted, I've refunded one.")).toBe(true);
    expect(listOpenFlags(db)).toHaveLength(0);
    const ai = answer();
    await askSupport(db, getBusiness(db, a)!, "Thanks!", ai);
    const history = (ai as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(history[0].role).toBe("user");
    expect(JSON.stringify(history)).toContain("Sorted, I've refunded one.");
  });

  it("ignores empty messages and trims very long ones", async () => {
    expect((await askSupport(db, getBusiness(db, a)!, "   ", answer())).flagged).toBe(false);
    await askSupport(db, getBusiness(db, a)!, "x".repeat(5000), answer());
    expect(listSupport(db, a)[0].body).toHaveLength(2000);
  });

  it("describes the company's real setup to the AI", () => {
    const prompt = systemPrompt(getBusiness(db, a)!, db);
    expect(prompt).toContain("Stripe not connected yet");
    expect(prompt).toMatch(/Products \(4\)/);
  });
});
