import { Suspense } from "react";
import Nav from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <Nav />
      <main className="content"><Suspense fallback={<p className="muted">Loading...</p>}>{children}</Suspense></main>
    </div>
  );
}
