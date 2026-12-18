export type Beat = { text: string; seconds: number };

/** Builds the two-part edit prompt (master style + timeline) from a locked script. */
export function buildEditPrompt(s: { frame1: string; hook: string; point: string; hisLine: string; end: string }, allowedNumbers: string[]): string {
  const nums = allowedNumbers.length ? [...new Set(allowedNumbers)].join(", ") : "none";
  return `Edit my talking-head reel into a calm, honest 9:16 video (1080x1920, 30 fps, target under 20 s). Use only my clip and the b-roll I give you. Never invent numbers, text, comments or stock footage. The only numbers allowed on screen: ${nums}.

LOOK: warm, slightly desaturated, soft contrast, light film grain, light vignette. Palette only: espresso #3D2B1F, cream #EFE6D8, sage #8A9A7E. Keep everything inside the safe zone (250 px top, 450 px bottom, 60 px sides).

CAPTIONS: word-by-word, 2 to 4 words, centred at y 1250 to 1450, cream, soft espresso shadow, one key word per phrase in italic sage. Pop-in 120 ms. No emojis. Captions must match my spoken words exactly.

PACING: remove silences over 0.3 s and filler. Change the framing every 2 to 3 s (110% punch-in, slow push-in). Hard cuts only.

BEATS:
1. 0:00 to 0:02  "${s.hook}"  Frame 1 on-screen text, top: "${s.frame1}".
2. 0:02 to 0:12  "${s.point}"
3. 0:12 to 0:16  "${s.hisLine}"
4. 0:16 to end   "${s.end}"  Hold the last frame, no zoom.

AUDIO: voice at -14 LUFS, noise removed. Soft pad at 8 to 12% volume, ducked under the voice. Silence for the last line.

NEVER add: stock footage, growth arrows, confetti, fake analytics or comments, glitch transitions, emoji stickers.
CHECK: it must work with sound off, with frame 1 readable in one second.`;
}
