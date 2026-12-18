import Link from "next/link";
import { Suspense } from "react";
const NAV = [["today", "Today"], ["calendar", "Calendar"], ["ideas", "Ideas"], ["library", "Library"]] as const;
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[200px_1fr]">
      <aside className="bg-[#3d2b1f] text-[#efe6d8] p-3 md:p-4 md:min-h-screen flex md:flex-col gap-1 items-center md:items-stretch flex-wrap">
        <div className="font-extrabold text-lg px-2 md:pb-4 mr-auto md:mr-0">Frame One</div>
        {NAV.map(([h, l]) => <Link key={h} href={`/${h}`} className="rounded-lg px-3 py-2 min-h-11 flex items-center hover:bg-white/10 text-[#efe6d8]/90">{l}</Link>)}
      </aside>
      <main className="p-4 md:p-8 max-w-5xl w-full"><Suspense fallback={<p className="opacity-60">Loading...</p>}>{children}</Suspense></main>
    </div>
  );
}
