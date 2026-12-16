import Link from "next/link";

// The platform's own front page. Each hire company lives at its own address, e.g. /demo.
export default function PlatformHome() {
  return (
    <main className="container">
      <div className="hero">
        <h1>Online booking for bouncy castle hire companies</h1>
        <p>
          Live availability, prices with delivery included, deposits that collect their own balance, and safety tests
          tracked for you.
        </p>
        <p>
          <Link className="btn" href="/demo">See the demo company</Link>
        </p>
      </div>
    </main>
  );
}
