"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard", label: "Sales" },
  { href: "/dashboard/deals", label: "Deals" },
  { href: "/dashboard/page-settings", label: "Page" },
  { href: "/dashboard/payouts", label: "Payouts" },
];

export function DashNav({ handle }: { handle: string }) {
  const path = usePathname();
  const current = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  return (
    <nav className="dash-nav" aria-label="Dashboard">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined}>{t.label}</Link>
      ))}
      <a href={`/${handle}`} target="_blank" rel="noopener">View page ↗</a>
    </nav>
  );
}
