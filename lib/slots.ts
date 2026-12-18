export type SlotKey = "ai" | "build" | "founder";
export type Slot = { key: SlotKey; name: string; pillar: string; brief: string; light?: boolean };

const AI: Slot = { key: "ai", name: "AI that matters", pillar: "AI translated", brief: "Big AI news and what it means for a normal person or business." };
const BUILD: Slot = { key: "build", name: "Inside the build", pillar: "The build", brief: "Extuter, Genartml products and consultation work in progress." };
const FOUNDER: Slot = { key: "founder", name: "Founder story", pillar: "Founder-led", brief: "Your own point of view, a decision, a mistake, a belief." };

// 0 = Sunday
const BY_DAY: Record<number, Slot> = {
  1: AI, 2: BUILD, 3: FOUNDER, 4: AI, 5: BUILD,
  6: { ...FOUNDER, name: "Founder-led", light: true },
  0: { ...FOUNDER, name: "Founder-led + shoot day", light: true },
};

/** date is "YYYY-MM-DD" (local calendar date, no timezone math). */
export function slotFor(date: string): Slot {
  const [y, m, d] = date.split("-").map(Number);
  return BY_DAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
