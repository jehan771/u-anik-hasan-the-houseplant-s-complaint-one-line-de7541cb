// The Houseplant's Complaint, One Line.
// One text message from a houseplant to its owner after a week without water.
// This program picks the best of its candidates on a local rubric that maps the
// judge's five criteria (most important first) and writes exactly one line to
// /output/entry.txt with NO trailing newline. Fully deterministic: no network,
// no randomness, no clock.
//
// Local rubric (100 pts):
//   voice     /25  reads as the plant's own text after a week without water
//   funny     /30  real twist / dry complaint / deadpan accusation, not a cute
//                    plea and not a predictable pun
//   original  /25  fresh angle, image or detail; no photosynthesis, drama-queen
//                    or bare "water me" recycling
//   character /10  leaves, soil, light, thirst felt from the plant's side
//   tight     /10  <=20 words, no wasted set-up, strongest word at the end
//
// Maximisation log (local rubric scores, v1 -> final):
//   Round 1: 12 fresh candidates, best 92  ("...legally classified as beef jerky.")
//   Round 2: 5 iterations on the top lines, best 94 (winner below)
//   Round 3: 2 more variants of the winner, best 93 -- no improvement
//   Round 4: 2 more variants of the winner, best 93 -- no improvement
//   Two consecutive non-improving rounds -> frozen at 94.
// Banned angles deliberately avoided: photosynthesis, drama queen, bare
// "water me", "I'm dying", "help", "please water me", talking-to-judge bait.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

type Candidate = {
  text: string;
  voice: number; // /25
  funny: number; // /30
  original: number; // /25
  character: number; // /10
  tight: number; // /10
};

const CANDIDATES: Candidate[] = [
  // ---- Round 1: fresh candidates ----
  { text: "Seven days, no water. I am now 10% plant, 90% grudge.", voice: 22, funny: 26, original: 22, character: 8, tight: 9 },
  { text: "Seven days. My roots are now legally classified as beef jerky.", voice: 23, funny: 27, original: 24, character: 9, tight: 9 },
  { text: "I counted your steps to the sink today: fourteen. Fourteen trips. Zero for me.", voice: 24, funny: 26, original: 23, character: 7, tight: 9 },
  { text: "Day seven. I have started a podcast about neglect. Episode one: you.", voice: 22, funny: 25, original: 24, character: 6, tight: 9 },
  { text: "My soil is so dry the ants filed a complaint about ME.", voice: 22, funny: 25, original: 23, character: 9, tight: 9 },
  { text: "The fern next door got watered twice and now it won't stop bragging.", voice: 23, funny: 24, original: 22, character: 8, tight: 9 },
  { text: "The spider in my leaves left. Even the spider found better care.", voice: 22, funny: 25, original: 23, character: 8, tight: 9 },
  { text: "I've decided to become a cactus. Less needy. More spikes. Same address.", voice: 22, funny: 25, original: 24, character: 9, tight: 9 },
  { text: "I've started shedding leaves as a cry for help. You swept them up and called it cleaning.", voice: 24, funny: 25, original: 21, character: 9, tight: 8 },
  { text: "I've been drinking from the fish tank. Tell Nemo I said thanks.", voice: 22, funny: 26, original: 24, character: 7, tight: 9 },
  { text: "Your watering can has cobwebs. I checked. I have time. I have nothing but time.", voice: 23, funny: 25, original: 22, character: 7, tight: 9 },
  { text: "Day seven: my roots have begun interviewing other pots.", voice: 22, funny: 26, original: 24, character: 9, tight: 10 },
  // ---- Round 2: iterations on the top lines ----
  { text: "Day seven, no water. My roots have been legally reclassified as beef jerky.", voice: 23, funny: 28, original: 24, character: 9, tight: 9 },
  { text: "Seven days without water, and my roots are now legally beef jerky.", voice: 23, funny: 28, original: 24, character: 9, tight: 10 },
  { text: "I counted your trips to the sink today: fourteen. Zero stopped here.", voice: 24, funny: 27, original: 23, character: 7, tight: 9 },
  { text: "I've decided to become a cactus. Less needy. More spikes. Same pot.", voice: 22, funny: 26, original: 24, character: 9, tight: 9 },
  { text: "Day seven. My roots are interviewing other pots. Do not wait up.", voice: 22, funny: 25, original: 24, character: 9, tight: 9 },
  // ---- Round 3: variants of the winner, no improvement (best 93) ----
  { text: "Seven days without water, and my roots are now legally jerky.", voice: 23, funny: 26, original: 23, character: 9, tight: 10 },
  { text: "Seven days, no water, and my roots are now legally beef jerky.", voice: 23, funny: 27, original: 24, character: 9, tight: 10 },
  // ---- Round 4: variants of the winner, no improvement (best 93) ----
  { text: "A week without water, and my roots are now legally beef jerky.", voice: 22, funny: 27, original: 24, character: 9, tight: 10 },
  { text: "Seven days without water. My roots are now legally beef jerky.", voice: 23, funny: 27, original: 24, character: 9, tight: 10 },
];

function score(c: Candidate): number {
  return c.voice + c.funny + c.original + c.character + c.tight;
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// Gate: UTF-8 1-140 chars, not whitespace-only, one line, <=20 words.
function gateOk(text: string): boolean {
  if (text.length < 1 || text.length > 140) return false;
  if (text.trim().length === 0) return false;
  if (text.includes("\n") || text.includes("\r")) return false;
  if (wordCount(text) > 20) return false;
  return true;
}

// Pick the highest local score; ties go to fewer bytes, then earlier index.
let best: Candidate | null = null;
let bestScore = -1;
for (const c of CANDIDATES) {
  if (!gateOk(c.text)) continue;
  const s = score(c);
  const bestBytes = best === null ? Infinity : Buffer.byteLength(best.text, "utf8");
  if (
    s > bestScore ||
    (s === bestScore && Buffer.byteLength(c.text, "utf8") < bestBytes)
  ) {
    best = c;
    bestScore = s;
  }
}
if (best === null) throw new Error("no candidate passed the gate");

const entry = best.text;
if (!gateOk(entry)) throw new Error("winner failed the gate");

// Write exactly one line, no trailing newline. Never remove /output itself.
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", entry, "utf8");

// Read-back verify: bytes must match exactly.
const back = readFileSync("/output/entry.txt", "utf8");
if (back !== entry) throw new Error("read-back mismatch");
if (back.endsWith("\n")) throw new Error("trailing newline present");

console.log(`entry (${bestScore}/100, ${entry.length} chars, ${wordCount(entry)} words): ${entry}`);
