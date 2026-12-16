import { PostcodeForm } from "@/components/PostcodeForm";
import { loadBusiness } from "@/lib/tenant";

export default async function BusinessHome({ params }: { params: Promise<{ business: string }> }) {
  const b = loadBusiness((await params).business);
  return (
    <div className="hero">
      <h1>Bouncy castles delivered to your party</h1>
      <p>Enter your postcode to see live availability and the full price, with delivery included. No surprise fees at checkout.</p>
      <PostcodeForm base={`/${b.slug}`} />
    </div>
  );
}
