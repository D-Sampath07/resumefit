import { stemmer } from "stemmer";

// ".net", "ci/cd", "c++", "c#" and "node.js" stay whole. Hyphens and slashes split words.
const TOKEN = /(?<![a-z0-9])\.net\b|\bci\/cd\b|[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+\+|#)?/g;

export function tokenise(input: string): string[] {
  return input.normalize("NFKC").toLowerCase().match(TOKEN) ?? [];
}

/** Common English words and job-description filler that say nothing about fit. */
const STOPWORDS = new Set(
  (
    "a about above across after again all also am an and any are as at be because been before being below between both but by " +
    "can cannot could did do does doing down during each few for from further had has have having he her here hers him his how " +
    "i if in into is it its itself just may me might more most must my no nor not now of off on once only or other our ours out " +
    "over own per same shall she should so some such than that the their theirs them then there these they this those through " +
    "to too under until up upon us very was we were what when where which while who whom why will with within without would " +
    "you your yours etc eg ie via using use used uses including include includes " +
    "team teams role roles candidate candidates ability able job work working works experience experienced skill skills strong " +
    "good great excellent knowledge understanding familiar familiarity requirement requirements required preferred plus bonus " +
    "responsibility responsibilities qualification qualifications looking join company opportunity year years month months " +
    "well new help like one two least degree related field position apply applicant internship intern"
  ).split(" "),
);

/** Returns the stem of a meaningful word, or null for stopwords, numbers and very short words. */
export function stemWord(token: string): string | null {
  if (token.length < 3 || /^\d+(\.\d+)*$/.test(token) || STOPWORDS.has(token)) return null;
  const stem = /^[a-z]+$/.test(token) ? stemmer(token) : token;
  return stem;
}
