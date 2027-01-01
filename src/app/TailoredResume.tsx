"use client";

import { useState } from "react";
import ResumeSheet from "./ResumeSheet";
import type { Keyword } from "@/lib/score";
import { parseResume, tailor } from "@/lib/tailor";

export default function TailoredResume({ text, keywords }: { text: string; keywords: Keyword[] }) {
  const [open, setOpen] = useState(false);
  const resume = open ? tailor(parseResume(text), keywords) : null;

  return (
    <div className="print-area space-y-3">
      <div className="rounded-lg border border-zinc-200 bg-white p-5 print:hidden dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">Tailored resume</h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Moves the most relevant skills, bullets and projects to the top. It adds no words. Check the preview, click any
          text to fix it, then save. In the print window, turn off &quot;Headers and footers&quot;.
        </p>
        <button type="button" onClick={() => (open ? window.print() : setOpen(true))}
          className="mt-3 rounded-md border border-zinc-900 px-4 py-2 text-sm font-semibold dark:border-zinc-100">
          {open ? "Save as PDF" : "Create tailored resume"}
        </button>
      </div>

      {resume && (
        <ResumeSheet resume={resume} editable />
      )}
    </div>
  );
}
