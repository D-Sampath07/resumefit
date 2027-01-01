import { scanSkills } from "./skills";
import { stemWord } from "./text";

// Hand-chosen heuristics, not learned from data.
export const COVERAGE_WEIGHT = 0.6;
export const LEXICAL_WEIGHT = 0.4;
export const LEXICAL_FULL = 0.5; // a cosine of 0.5 or more counts as 100
export const SKILL_BASE = 2.5;
export const MAX_KEYWORDS = 30;

export interface Keyword {
  term: string;
  weight: number;
}

export interface ScoreResult {
  score: number;
  coverage: number;
  lexical: number;
  matched: Keyword[];
  missing: Keyword[];
}

interface Doc {
  counts: Map<string, number>; // "skill:Name" or "word:stem" -> occurrences
  labels: Map<string, string>; // key -> readable form
}

function analyse(text: string): Doc {
  const counts = new Map<string, number>();
  const labels = new Map<string, string>();
  const { skills, rest } = scanSkills(text);
  for (const [name, count] of skills) {
    counts.set(`skill:${name}`, count);
    labels.set(`skill:${name}`, name);
  }
  for (const token of rest) {
    const stem = stemWord(token);
    if (!stem) continue;
    const key = `word:${stem}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (!labels.has(key)) labels.set(key, token);
  }
  return { counts, labels };
}

// Plain code-unit comparison: the same order on every machine and locale.
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function jdKeywords(jd: Doc) {
  return [...jd.counts]
    .filter(([key, count]) => key.startsWith("skill:") || count >= 2)
    .map(([key, count]) => ({
      key,
      term: jd.labels.get(key)!,
      weight: (key.startsWith("skill:") ? SKILL_BASE : 1) * (1 + Math.log(count)),
    }))
    .sort((a, b) => b.weight - a.weight || compare(a.key, b.key))
    .slice(0, MAX_KEYWORDS);
}

function cosine(a: Doc, b: Doc): number {
  const vector = (doc: Doc) => new Map([...doc.counts].map(([k, c]) => [k, 1 + Math.log(c)]));
  const va = vector(a);
  const vb = vector(b);
  const norm = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
  let dot = 0;
  for (const [key, x] of va) dot += x * (vb.get(key) ?? 0);
  const length = norm(va) * norm(vb);
  return length ? dot / length : 0;
}

const round = (x: number) => Math.round(x * 100) / 100;

/** Returns null when the job description has no usable keywords. */
export function scoreResume(resumeText: string, jdText: string): ScoreResult | null {
  const resume = analyse(resumeText);
  const jd = analyse(jdText);
  const keywords = jdKeywords(jd);
  if (keywords.length === 0) return null;

  const matched: Keyword[] = [];
  const missing: Keyword[] = [];
  let have = 0;
  let total = 0;
  for (const { key, term, weight } of keywords) {
    total += weight;
    const found = resume.counts.has(key);
    if (found) have += weight;
    (found ? matched : missing).push({ term, weight: round(weight) });
  }

  const coverage = (100 * have) / total;
  const lexical = Math.min(100, (100 * cosine(resume, jd)) / LEXICAL_FULL);
  return {
    score: Math.round(COVERAGE_WEIGHT * coverage + LEXICAL_WEIGHT * lexical),
    coverage: Math.round(coverage),
    lexical: Math.round(lexical),
    matched,
    missing,
  };
}
