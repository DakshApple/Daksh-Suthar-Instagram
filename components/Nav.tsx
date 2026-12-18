"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ITEMS: [string, string, string][] = [
  ["/today", "Today", "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1M12 8a4 4 0 100 8 4 4 0 000-8z"],
  ["/week", "Week", "M4 5h16v15H4zM4 10h16M9 3v4M15 3v4"],
  ["/calendar", "Calendar", "M4 6h16M4 12h16M4 18h10"],
  ["/insights", "Insights", "M5 20V10M12 20V4M19 20v-7"],
  ["/creators", "Creators", "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21c0-4 4-6 8-6s8 2 8 6"],
  ["/road", "Road to 1,000", "M3 17l6-6 4 4 8-9M15 6h6v6"],
  ["/ideas", "Ideas", "M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z"],
  ["/library", "Library", "M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 .8-3.5 13.2-3-.8z"],
  ["/settings", "Settings", "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6"],
];

export default function Nav() {
  const path = usePathname();
  return (
    <aside className="side" aria-label="Main">
      <div className="brand"><i className="brand-mark" />Frame One</div>
      <nav className="contents" aria-label="Pages">
        {ITEMS.map(([href, label, d]) => (
          <Link key={href} href={href} className="nav-link" aria-current={path === href ? "page" : undefined}>{I(d)}<span>{label}</span></Link>
        ))}
      </nav>
      <div className="foot">Instagram only. Hook on screen in frame one.</div>
    </aside>
  );
}
