"use client";

import { useState, type ChangeEvent } from "react";
import type { DraftFields } from "@/lib/draft";
import { extractText } from "@/lib/pdf";

export default function AiDraft({ onDraft }: { onDraft: (fields: DraftFields) => boolean }) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  async function fromPdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const text = await extractText(file);
      if (!text) return setError("No text found in that PDF.");
      setNotes((old) => [old, text].filter(Boolean).join("\n\n").slice(0, 20_000));
    } catch {
      setError("Could not read that PDF.");
    }
  }

  async function draft() {
    setBusy(true);
    setError("");
    setWarnings([]);
    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.error);
      if (onDraft(data.fields)) setWarnings(data.warnings);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5 print:hidden dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="font-semibold">Fill with AI</h2>
      <label htmlFor="notes" className="mt-1 block text-sm text-zinc-500 dark:text-zinc-400">
        Write rough notes in any style, or add an old resume or LinkedIn profile PDF.
      </label>
      <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={7} maxLength={20_000}
        placeholder="3rd year CSE student. did an internship at ... where i ... . made a project using ... . know python, git ..."
        className="mt-2 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
      <label className="mt-2 block text-sm">
        Add a PDF: <input type="file" accept="application/pdf" onChange={fromPdf} className="text-sm" />
      </label>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        These notes are sent to our server and to Google&apos;s Gemini API, which may use free-tier data to improve its
        products. Emails and phone numbers are removed first; names and links are not.
      </p>
      <button type="button" onClick={draft} disabled={busy || notes.trim().length < 50}
        className="mt-3 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900">
        {busy ? "Writing…" : "Fill the form"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {warnings.map((w) => <p key={w} className="mt-2 text-sm text-amber-700 dark:text-amber-300">{w}</p>)}
    </div>
  );
}
