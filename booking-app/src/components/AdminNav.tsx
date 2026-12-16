import Link from "next/link";
import { logoutAction } from "@/app/[business]/admin/actions";

const PAGES = [
  { path: "", label: "Diary" },
  { path: "/setup", label: "Products, areas and settings" },
  { path: "/look", label: "Website look" },
  { path: "/messages", label: "Emails and texts" },
  { path: "/payments", label: "Card payments" },
  { path: "/help", label: "Help" },
];

export function AdminNav({ slug, current }: { slug: string; current: "" | "/setup" | "/look" | "/messages" | "/payments" | "/help" }) {
  return (
    <nav className="admin-nav" aria-label="Admin">
      {PAGES.map((p) =>
        p.path === current ? (
          <strong key={p.path} aria-current="page">
            {p.label}
          </strong>
        ) : (
          <Link key={p.path} href={`/${slug}/admin${p.path}`}>
            {p.label}
          </Link>
        ),
      )}
      <form action={logoutAction} style={{ marginLeft: "auto" }}>
        <input type="hidden" name="business" value={slug} />
        <button className="btn btn-small btn-secondary" type="submit">
          Log out
        </button>
      </form>
    </nav>
  );
}
