"use client";
import { useFormStatus } from "react-dom";
export function SubmitButton({ children, className = "btn", pending }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending: p } = useFormStatus();
  return <button className={className} disabled={p} aria-busy={p}>{p ? pending ?? "Working..." : children}</button>;
}
