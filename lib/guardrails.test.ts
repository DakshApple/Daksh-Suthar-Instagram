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
