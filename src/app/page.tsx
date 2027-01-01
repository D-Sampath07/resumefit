"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent } from "react";
import type { Feedback } from "@/lib/llm";
import { extractText } from "@/lib/pdf";
import TailoredResume from "./TailoredResume";
import type { Keyword, ScoreResult } from "@/lib/score";

type Analysis = ScoreResult & { feedback: Feedback | null; feedbackError: string | null };
type Run = { date: string; title: string; score: number };

const HISTORY_KEY = "resumefit-history";

const SAMPLE_JD = `Software Development Engineer Intern
We are looking for an intern to build and ship features for our web platform.
Requirements:
- Strong programming skills in Java, Python or C++
- Good understanding of data structures, algorithms and object oriented design
- Experience with JavaScript or TypeScript, React and Node.js
- Familiarity with SQL databases such as PostgreSQL or MySQL
- Knowledge of REST APIs, Git and Linux
Nice to have: Docker, AWS, CI/CD, system design basics.
You will write unit tests, review code and work with a distributed team on scalable services.`;

const card =
  "rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900";
const field =
  "mt-3 w-full rounded-md border border-zinc-300 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-100 dark:border-zinc-700 dark:bg-zinc-950";
const link = "underline underline-offset-4 decoration-zinc-400 hover:decoration-current";

export default function Home() {
  const [resume, setResume] = useState("");
  const [fileName, setFileName] = useState("");
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState<"" | "reading" | "analysing">("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [history, setHistory] = useState<Run[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
      if (Array.isArray(saved)) setHistory(saved);
    } catch {}
  }, []);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setResume("");
    setResult(null);
    setFileName(file.name);
    if (file.size > 5 * 1024 * 1024) return setError("Choose a PDF under 5 MB.");
    setBusy("reading");
    try {
      const text = await extractText(file);
      if (!text) setError("No text found. This PDF looks like a scanned image. Export it from your editor instead.");
      setResume(text.slice(0, 20_000));
    } catch {
      setError("Could not read that PDF. It may be damaged or password protected.");
    } finally {
      setBusy("");
    }
  }

  async function analyse() {
    setError("");
    setResult(null);
    setBusy("analysing");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: resume, jdText: jd }),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.error);
      setResult(data);
      const title = jd.trim().split("\n")[0].slice(0, 60);
      const next = [{ date: new Date().toLocaleDateString(), title, score: data.score }, ...history].slice(0, 10);
      setHistory(next);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {}
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            ResumeFit
          </h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">See how your resume matches a job description.</p>
        </div>
        <ThemeToggle />
      </header>

      <p className="text-sm">
        No resume yet?{" "}
        <Link href="/create" className={link}>Create one from scratch</Link>
      </p>

      <section className={card}>
        <h2 className="font-semibold"><Step n={1} />Your resume (PDF)</h2>
        <label className="mt-3 block cursor-pointer rounded-md border-2 border-dashed border-zinc-300 p-6 text-center hover:border-zinc-900 focus-within:border-zinc-900 dark:border-zinc-700 dark:hover:border-zinc-100 dark:focus-within:border-zinc-100">
          <input id="pdf" type="file" accept="application/pdf" onChange={onFile} disabled={busy !== ""} className="sr-only" />
          <span className="block break-all font-medium">{fileName || "Choose a PDF"}</span>
          <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
            {fileName ? "Click to choose another file" : "Up to 5 MB"}
          </span>
        </label>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Your PDF file stays in your browser. Its text is sent to our server and to Google&apos;s Gemini API, which may
          use free-tier data to improve its products. Remove anything you don&apos;t want shared.
        </p>
        {busy === "reading" && <p className="mt-2 text-sm">Reading {fileName}…</p>}
        {resume && (
          <details className="mt-2 text-sm">
            <summary className={`cursor-pointer ${link}`}>Check or edit the extracted text</summary>
            <textarea aria-label="Extracted resume text" value={resume} onChange={(e) => setResume(e.target.value)}
              maxLength={20_000} rows={10} className={field} />
          </details>
        )}
      </section>

      <section className={card}>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="jd" className="font-semibold"><Step n={2} />Job description</label>
          <button type="button" onClick={() => setJd(SAMPLE_JD)} className={`text-sm ${link}`}>
            Load sample JD
          </button>
        </div>
        <textarea id="jd" value={jd} onChange={(e) => setJd(e.target.value)} maxLength={20_000} rows={8}
          placeholder="Paste the full job description" className={field} />
      </section>

      <button type="button" onClick={analyse} disabled={busy !== "" || resume.length < 100 || jd.length < 100}
        className="w-full rounded-md bg-zinc-900 py-3.5 font-semibold text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 disabled:cursor-not-allowed disabled:opacity-40">
        {busy === "analysing" ? "Analysing…" : "Analyze"}
      </button>
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
      {!result && !error && !busy && (
        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
          Add a resume and a job description (at least 100 characters each) to see a score.
        </p>
      )}

      {result && <Results result={result} />}
      {result && <TailoredResume key={resume + JSON.stringify(result.matched)} text={resume} keywords={result.matched} />}

      {history.length > 0 && (
        <section className={card}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">History</h2>
            <button type="button" className="text-sm text-zinc-500 underline"
              onClick={() => { setHistory([]); try { localStorage.removeItem(HISTORY_KEY); } catch {} }}>
              Clear
            </button>
          </div>
          <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
            {history.map((run, i) => (
              <li key={i} className="flex justify-between gap-3 py-1">
                <span className="min-w-0 truncate">{run.date} · {run.title}</span>
                <span className="font-semibold">{run.score}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function Results({ result }: { result: Analysis }) {
  const { feedback } = result;
  const tone =
    result.score >= 70 ? "text-emerald-600 dark:text-emerald-400"
    : result.score >= 40 ? "text-amber-600 dark:text-amber-400"
    : "text-rose-600 dark:text-rose-400";
  return (
    <div className="space-y-5">
      <section className={`${card} flex flex-col items-center gap-6 sm:flex-row`}>
        <svg viewBox="0 0 120 120" className={`h-36 w-36 shrink-0 ${tone}`} role="img"
          aria-label={`Match score ${result.score} out of 100`}>
          <circle cx="60" cy="60" r="52" fill="none" strokeWidth="11" className="stroke-zinc-200 dark:stroke-zinc-800" />
          <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round"
            pathLength="100" strokeDasharray={`${result.score} 100`} transform="rotate(-90 60 60)" />
          <text x="60" y="71" textAnchor="middle" fontSize="32" fontWeight="800" fill="currentColor">{result.score}</text>
        </svg>
        <div className="w-full space-y-3 text-sm">
          <Bar label="Keyword coverage" value={result.coverage} />
          <Bar label="Lexical similarity" value={result.lexical} />
          <p className="text-zinc-500 dark:text-zinc-400">
            Score = 60% coverage + 40% similarity. It compares words, not meaning.
          </p>
        </div>
      </section>

      <section className={card}>
        <Chips title="Matched keywords" items={result.matched} style="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" />
        <Chips title="Missing keywords" items={result.missing} style="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" />
      </section>

      {result.feedbackError && <p className="rounded-md bg-zinc-100 p-3 text-sm dark:bg-zinc-800">{result.feedbackError}</p>}
      {feedback && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Verdict</h2>
            <p className="mt-1 text-sm">{feedback.verdict}</p>
          </section>
          <List title="Strengths" items={feedback.strengths} />
          <List title="Gaps" items={feedback.gaps} />
          <section className={card}>
            <h2 className="font-semibold">Rewritten bullets</h2>
            {feedback.bullets.map((b, i) => <Bullet key={`${i}-${b.improved}`} {...b} />)}
          </section>
          <List title="Action plan" items={feedback.actionPlan} />
        </>
      )}
    </div>
  );
}

function Chips({ title, items, style }: { title: string; items: Keyword[]; style: string }) {
  return (
    <div className="mb-3 last:mb-0">
      <h2 className="font-semibold">{title} ({items.length})</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.length === 0 && <span className="text-sm text-zinc-500 dark:text-zinc-400">None</span>}
        {items.map((k) => <span key={k.term} className={`rounded-full px-3 py-1 text-sm ${style}`}>{k.term}</span>)}
      </div>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className={card}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
    </section>
  );
}

function Bullet({ original, improved }: { original: string; improved: string }) {
  const [label, setLabel] = useState("Copy");
  return (
    <div className="mt-3 border-t border-zinc-100 dark:border-zinc-800 pt-3 text-sm">
      <p className="text-zinc-500 dark:text-zinc-400">{original}</p>
      <p className="mt-1">{improved}</p>
      <button type="button" className={`mt-1 ${link}`}
        onClick={() => navigator.clipboard.writeText(improved).then(() => setLabel("Copied"), () => setLabel("Copy failed"))}>
        {label}
      </button>
    </div>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900">
      {n}
    </span>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="flex justify-between">
        <span>{label}</span>
        <b>{value}</b>
      </p>
      <div className="mt-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div className="h-2 rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("resumefit-theme", next);
    } catch {}
  }
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark mode"
      className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900">
      <span className="dark:hidden">🌙 Dark</span>
      <span className="hidden dark:inline">☀️ Light</span>
    </button>
  );
}
