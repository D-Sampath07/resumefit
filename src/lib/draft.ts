import { z } from "zod";
import type { Form } from "./build";
import { scanSkills } from "./skills";

const entry = z.object({ title: z.string(), bullets: z.array(z.string()) });

export const DraftSchema = z.object({
  summary: z.string(),
  education: z.array(z.string()),
  skills: z.array(z.object({ label: z.string(), items: z.array(z.string()) })),
  experience: z.array(entry),
  projects: z.array(entry),
});

export type Draft = z.infer<typeof DraftSchema>;
export type DraftFields = Omit<Form, "name" | "contact">;

/**
 * Checks the AI's draft against the user's notes with code, not trust:
 * skills that are not in the notes are dropped, and new numbers are reported.
 */
export function checkDraft(draft: Draft, notes: string): { fields: DraftFields; warnings: string[] } {
  const source = notes.toLowerCase();
  const known = scanSkills(notes).skills;
  const inNotes = (item: string) => {
    const found = [...scanSkills(item).skills.keys()];
    if (found.length) return found.every((skill) => known.has(skill));
    const escaped = item.toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(source);
  };

  const dropped: string[] = [];
  const skills = draft.skills
    .map(({ label, items }) => {
      const kept = items.filter((item) => inNotes(item) || (dropped.push(item), false));
      return kept.length ? `${label}: ${kept.join(", ")}` : "";
    })
    .filter(Boolean);

  const toForm = (list: Draft["experience"]) =>
    list.length
      ? list.map((e) => ({ title: e.title, bullets: e.bullets.join("\n") }))
      : [{ title: "", bullets: "" }];

  const fields: DraftFields = {
    summary: draft.summary,
    education: draft.education.join("\n"),
    skills: skills.join("\n"),
    experience: toForm(draft.experience),
    projects: toForm(draft.projects),
  };

  const numbers = (text: string) => text.replace(/(\d),(?=\d)/g, "$1").match(/\d+(\.\d+)?/g) ?? [];
  const given = new Set(numbers(notes));
  const written = [draft.summary, ...draft.education, ...[...draft.experience, ...draft.projects].flatMap((e) => [e.title, ...e.bullets])];
  const added = [...new Set(written.flatMap(numbers).filter((n) => !given.has(n)))];

  const warnings: string[] = [];
  if (dropped.length) warnings.push(`Removed skills that are not in your notes: ${dropped.join(", ")}.`);
  if (added.length) warnings.push(`Check these numbers, which are not in your notes: ${added.join(", ")}.`);
  return { fields, warnings };
}
