import type { ReactNode } from "react";

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="row between" style={{ marginBottom: 20, alignItems: "flex-start" }}>
      <div><h1 className="h1">{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}
export const Kpi = ({ v, l }: { v: string; l: string }) => <div className="kpi"><b>{v}</b><span>{l}</span></div>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="card muted" style={{ textAlign: "center", padding: 28 }}>{children}</div>;

export function Bar({ label, pct, value, low }: { label: string; pct: number; value: string; low?: boolean }) {
  return (
    <div className="bar-row"><span>{label}</span><div className="bar-track"><div className={`bar-fill${low ? " lo" : ""}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} /></div><b>{value}</b></div>
  );
}
