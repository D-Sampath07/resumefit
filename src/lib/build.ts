import type { Entry, Resume } from "./tailor";

export interface Form {
  name: string;
  contact: string;
  summary: string;
  education: string;
  skills: string;
  experience: { title: string; bullets: string }[];
  projects: { title: string; bullets: string }[];
}

export const EMPTY_FORM: Form = {
  name: "", contact: "", summary: "", education: "", skills: "",
  experience: [{ title: "", bullets: "" }],
  projects: [{ title: "", bullets: "" }],
};

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

/** Turns the form into the template's structure. Empty sections are left out. */
export function buildResume(form: Form): Resume {
  const entries = (list: Form["experience"]): Entry[] =>
    list
      .map((e) => ({ title: e.title.trim(), bullets: lines(e.bullets).map((b) => b.replace(/^[•*-]\s*/, "")) }))
      .filter((e) => e.title || e.bullets.length);

  return {
    name: form.name.trim(),
    contact: lines(form.contact),
    sections: [
      { heading: "Summary", lines: lines(form.summary.replace(/\n/g, " ")), entries: [] },
      { heading: "Education", lines: lines(form.education), entries: [] },
      { heading: "Technical Skills", lines: lines(form.skills), entries: [] },
      { heading: "Experience", lines: [], entries: entries(form.experience) },
      { heading: "Projects", lines: [], entries: entries(form.projects) },
    ].filter((s) => s.lines.length || s.entries.length),
  };
}
