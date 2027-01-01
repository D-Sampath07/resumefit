// Tailoring only REORDERS lines that are already in the resume. Nothing is written or added,
// so it cannot invent a skill. It runs in the browser without any AI call.
import type { Keyword } from "./score";
import { scanSkills, SKILL_NAMES } from "./skills";
import { stemWord } from "./text";

export interface Entry {
  title: string;
  bullets: string[];
}

export interface Section {
  heading: string;
  lines: string[]; // plain lines (summary, education, skills)
  entries: Entry[]; // titled blocks with bullets (experience, projects)
}

export interface Resume {
  name: string;
  contact: string[];
  sections: Section[];
}

const HEADING =
  /^(summary|profile|objective|education|(technical )?skills|(work )?experience|internships?|(personal |academic )?projects|achievements|certifications?|awards|publications|activities|positions? of responsibility)$/i;
const BULLET = /^[•▪●◦‣∙*-]\s+/;

const hasEntries = (heading: string) => /experience|internship|project/i.test(heading);

export function parseResume(text: string): Resume {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const resume: Resume = { name: lines.shift() ?? "", contact: [], sections: [] };
  let section: Section | undefined;

  for (const line of lines) {
    if (HEADING.test(line)) {
      section = { heading: line, lines: [], entries: [] };
      resume.sections.push(section);
    } else if (!section) {
      resume.contact.push(line);
    } else if (hasEntries(section.heading)) {
      addEntryLine(section, line);
    } else {
      addPlainLine(section, line);
    }
  }
  return resume;
}

function addPlainLine(section: Section, line: string) {
  const last = section.lines.length - 1;
  const joins =
    last >= 0 &&
    (/summary|profile|objective/i.test(section.heading) ||
      (/skills/i.test(section.heading) && !/^[^,:]{2,40}:/.test(line)));
  if (joins) section.lines[last] += ` ${line}`;
  else section.lines.push(line);
}

function addEntryLine(section: Section, line: string) {
  let entry = section.entries[section.entries.length - 1];
  if (BULLET.test(line)) {
    if (!entry) section.entries.push((entry = { title: "", bullets: [] }));
    entry.bullets.push(line.replace(BULLET, ""));
    return;
  }
  const previous = entry?.bullets[entry.bullets.length - 1];
  const newTitle = !entry || line.includes(" | ") || (!!previous && /[.!?]$/.test(previous) && /\b20\d\d\b/.test(line));
  if (newTitle) section.entries.push({ title: line, bullets: [] });
  else if (previous !== undefined) entry.bullets[entry.bullets.length - 1] += ` ${line}`;
  else entry.title += ` ${line}`;
}

/** Splits "a, b (c, d), e" at commas that are outside brackets. */
function splitItems(list: string): string[] {
  return list.split(/,(?![^()]*\))/).map((s) => s.trim()).filter(Boolean);
}

function relevanceOf(keywords: Keyword[]) {
  return (text: string): number => {
    const { skills, rest } = scanSkills(text);
    const stems = new Set(rest.map(stemWord));
    return keywords.reduce((sum, { term, weight }) => {
      const found = SKILL_NAMES.includes(term) ? skills.has(term) : stems.has(stemWord(term));
      return found ? sum + weight : sum;
    }, 0);
  };
}

/** Most relevant first. Equal items keep their original order. */
const byRelevance = <T>(items: T[], score: (item: T) => number): T[] =>
  items
    .map((item, i) => ({ item, i, s: score(item) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);

export function tailor(resume: Resume, keywords: Keyword[]): Resume {
  const relevance = relevanceOf(keywords);
  const entryText = (e: Entry) => [e.title, ...e.bullets].join("\n");

  return {
    ...resume,
    sections: resume.sections.map((section) => {
      if (/skills/i.test(section.heading)) {
        const lines = section.lines.map((line) => {
          const match = /^([^,:]{2,40}:)\s*(.*)$/.exec(line);
          const items = byRelevance(splitItems(match ? match[2] : line), relevance).join(", ");
          return match ? `${match[1]} ${items}` : items;
        });
        return { ...section, lines: byRelevance(lines, relevance) };
      }
      if (!hasEntries(section.heading)) return section;
      const entries = section.entries.map((e) => ({ ...e, bullets: byRelevance(e.bullets, relevance) }));
      // Jobs stay in date order; projects can be reordered.
      return { ...section, entries: /project/i.test(section.heading) ? byRelevance(entries, (e) => relevance(entryText(e))) : entries };
    }),
  };
}
