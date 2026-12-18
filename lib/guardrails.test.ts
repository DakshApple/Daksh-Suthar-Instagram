import { describe, it, expect } from "vitest";
import { checkScript, extractNumbers } from "./guardrails";
import { similarity, maxSimilarity } from "./similarity";
import { slotFor, addDays } from "./slots";

const ok = { frame1: "Your missed calls got cheaper", hook: "Every missed call is a lost order.", point: "Voice AI is now free.", hisLine: "I'm building one at Genartml.", end: "Send this to a shop owner." };

describe("guardrails", () => {
  it("passes a clean script", () => expect(checkScript(ok)).toEqual([]));
  it("blocks client claims", () => expect(checkScript({ ...ok, hisLine: "A client asked me for this." }).map((i) => i.rule)).toContain("client-claim"));
  it("blocks age angle", () => expect(checkScript({ ...ok, hook: "I'm 18 and I run a company." }).map((i) => i.rule)).toContain("age"));
  it("blocks hype words", () => expect(checkScript({ ...ok, point: "This is insane." }).map((i) => i.rule)).toContain("hype"));
  it("limits frame 1 to 6 words", () => expect(checkScript({ ...ok, frame1: "one two three four five six seven" }).map((i) => i.rule)).toContain("frame1"));
  it("flags blanks", () => expect(checkScript({ ...ok, hisLine: "It broke on [fill: real thing]." }).map((i) => i.rule)).toContain("blank"));
  it("flags untraced numbers, allows sourced ones", () => {
    expect(checkScript({ ...ok, point: "It saves 40% of calls." }).map((i) => i.rule)).toContain("number");
    expect(checkScript({ ...ok, point: "It saves 40% of calls." }, extractNumbers(["40% saved"]))).toEqual([]);
  });
});
describe("similarity", () => {
  it("detects repeated angle", () => expect(similarity("Google AI training switch in settings", "google switch for ai training")).toBeGreaterThan(0.4));
  it("unrelated is low", () => expect(similarity("voice agent for clinics", "nvidia stock eleven days")).toBeLessThan(0.2));
  it("maxSimilarity returns best match", () => expect(maxSimilarity("ai shopping button", ["ai shopping final button", "tv ads"]).match).toBe("ai shopping final button"));
});
describe("slots", () => {
  it("maps weekdays (Dec 2026)", () => { expect(slotFor("2026-12-21").key).toBe("ai"); expect(slotFor("2026-12-22").key).toBe("build"); expect(slotFor("2026-12-23").key).toBe("founder"); expect(slotFor("2026-12-27").light).toBe(true); });
  it("addDays crosses months", () => expect(addDays("2026-12-31", 1)).toBe("2027-01-01"));
});

import { recommend, groupBy, sendsPerReach, pctWatched, type Row } from "./insights";
import { outlierMultiples, guessHookType } from "./creators";
import { checkScript as cs } from "./guardrails";

const mk = (o: Partial<Row>): Row => ({ id: Math.random().toString(), date: "2026-12-01", slot: "ai", format: "broll", hookType: "statement", lengthS: 15, reach: 1000, views: 1200, shares: 30, saves: 5, likes: 50, comments: 2, avgWatchS: 8, skipRate: 0.3, follows: 1, title: "t", ...o });
describe("insights", () => {
  it("computes sends per reach and % watched", () => { const r = mk({}); expect(sendsPerReach(r)).toBeCloseTo(0.03); expect(pctWatched(r)).toBeCloseTo(8 / 15); });
  it("returns null without reach or length", () => { expect(sendsPerReach(mk({ reach: null }))).toBeNull(); expect(pctWatched(mk({ lengthS: null }))).toBeNull(); });
  it("says wait below 3 reels", () => expect(recommend([mk({}), mk({})])[0].kind).toBe("wait"));
  it("recommends keep and drop with enough reels", () => {
    const rows = [...Array(3)].map(() => mk({ format: "broll", shares: 40 })).concat([...Array(3)].map(() => mk({ format: "face", shares: 10 })));
    const r = recommend(rows);
    expect(r.some((x) => x.kind === "keep" && x.text.includes("broll"))).toBe(true);
    expect(r.some((x) => x.kind === "drop" && x.text.includes("face"))).toBe(true);
  });
  it("groups and sorts best first", () => { const g = groupBy([mk({ format: "a", shares: 10 }), mk({ format: "b", shares: 50 })], (r) => r.format); expect(g[0].key).toBe("b"); });
});
describe("creators", () => {
  it("outlier multiple vs own median, needs 3 reels", () => {
    const m = outlierMultiples([{ id: "1", creatorId: "a", views: 100 }, { id: "2", creatorId: "a", views: 100 }, { id: "3", creatorId: "a", views: 600 }, { id: "4", creatorId: "b", views: 900 }]);
    expect(m.get("3")).toBe(6); expect(m.has("4")).toBe(false);
  });
  it("guesses hook types", () => { expect(guessHookType("Would you pay for this?")).toBe("question"); expect(guessHookType("3 tools nobody uses")).toBe("list"); expect(guessHookType("My first product had 12 users")).toBe("number"); expect(guessHookType("Most AI products die")).toBe("statement"); });
});
describe("rule toggles", () => {
  it("hype check can be switched off, client claims cannot", () => {
    const s = { frame1: "ok", hook: "This is insane", point: "a client asked", hisLine: "x", end: "y" };
    const r = cs(s, [], { hype: false, numbers: true }).map((i) => i.rule);
    expect(r).not.toContain("hype"); expect(r).toContain("client-claim");
  });
});
