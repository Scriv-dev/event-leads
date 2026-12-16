import { PostcodeForm } from "@/components/PostcodeForm";

export default function Home() {
  return (
    <div className="hero">
      <h1>Bouncy castles delivered to your party</h1>
      <p>Enter your postcode to see live availability and the full price, with delivery included. No surprise fees at checkout.</p>
      <PostcodeForm />
    </div>
  );
}
