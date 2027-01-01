"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buildResume, EMPTY_FORM, type Form } from "@/lib/build";
import ResumeSheet from "../ResumeSheet";
import AiDraft from "./AiDraft";
import type { DraftFields } from "@/lib/draft";

const KEY = "resumefit-draft";
const card = "rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900";
const field =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:border-zinc-100";
const button = "rounded-md border border-zinc-900 px-4 py-2 text-sm font-semibold disabled:opacity-40 dark:border-zinc-100";

type TextKey = "name" | "contact" | "summary" | "education" | "skills";
const FIELDS: [TextKey, string, string, number][] = [
  ["name", "Name", "Your full name", 1],
  ["contact", "Contact", "Phone | email | city | GitHub link", 1],
  ["summary", "Summary", "Two or three sentences about you and the role you want", 3],
  ["education", "Education (one line each)", "College | Expected year\nDegree · CGPA", 3],
  ["skills", "Skills (one group per line)", "Languages: Python, Java\nTools: Git, Linux", 4],
];

export default function Create() {
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved?.experience && saved?.projects) setForm({ ...EMPTY_FORM, ...saved });
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(form));
    } catch {}
  }, [form, loaded]);

  const update = (kind: "experience" | "projects", i: number, key: "title" | "bullets", value: string) =>
    setForm({ ...form, [kind]: form[kind].map((e, j) => (j === i ? { ...e, [key]: value } : e)) });

  // Returns false if the user chooses to keep what they already typed.
  function applyDraft(fields: DraftFields) {
    const typed = [form.summary, form.education, form.skills, ...form.experience.map((e) => e.title + e.bullets), ...form.projects.map((e) => e.title + e.bullets)];
    if (typed.some((t) => t.trim()) && !window.confirm("Replace what is in the form? Name and contact are kept.")) return false;
    setForm({ ...form, ...fields });
    return true;
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <header className="print:hidden">
        <Link href="/" className="text-sm underline underline-offset-4">Back to analysis</Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Create a resume</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Fill the form yourself, or let AI start it. Typing in the form sends nothing. The draft is saved in this browser, so clear it on a shared computer.
        </p>
      </header>

      <AiDraft onDraft={applyDraft} />

      <div className={`${card} space-y-3 print:hidden`}>
        {FIELDS.map(([key, label, hint, rows]) => (
          <label key={key} className="block text-sm font-semibold">
            {label}
            <textarea value={form[key]} rows={rows} placeholder={hint} className={`${field} font-normal`}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
      </div>

      {(["experience", "projects"] as const).map((kind) => (
        <div key={kind} className={`${card} space-y-3 print:hidden`}>
          <h2 className="font-semibold capitalize">{kind}</h2>
          {form[kind].map((entry, i) => (
            <div key={i} className="space-y-1">
              <input value={entry.title} aria-label={`${kind} ${i + 1} title`} className={field}
                placeholder={kind === "experience" ? "Role, company | dates" : "Project name | tools"}
                onChange={(e) => update(kind, i, "title", e.target.value)} />
              <textarea value={entry.bullets} aria-label={`${kind} ${i + 1} bullets`} rows={3} className={field}
                placeholder="One point per line: what you did, how, and the result"
                onChange={(e) => update(kind, i, "bullets", e.target.value)} />
            </div>
          ))}
          <button type="button" className={button}
            onClick={() => setForm({ ...form, [kind]: [...form[kind], { title: "", bullets: "" }] })}>
            Add another
          </button>
        </div>
      ))}

      <div className="flex gap-3 print:hidden">
        <button type="button" className={button} disabled={!form.name.trim()} onClick={() => window.print()}>
          Save as PDF
        </button>
        <button type="button" className="text-sm underline underline-offset-4"
          onClick={() => { if (window.confirm("Clear the whole draft?")) setForm(EMPTY_FORM); }}>
          Clear draft
        </button>
      </div>

      <div className="print-area">
        <ResumeSheet resume={buildResume(form)} />
      </div>
    </main>
  );
}
