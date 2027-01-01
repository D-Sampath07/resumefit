import type { Resume } from "@/lib/tailor";

/** The one resume template, used for tailoring and for building from scratch. */
export default function ResumeSheet({ resume, editable = false }: { resume: Resume; editable?: boolean }) {
  return (
    <article contentEditable={editable} suppressContentEditableWarning aria-label="Resume preview"
      className="resume-sheet break-words rounded-lg border border-zinc-200 bg-white p-6 text-[13px] leading-snug text-black">
      <h1 className="text-center text-xl font-bold">{resume.name}</h1>
      {resume.contact.map((line, i) => <p key={i} className="text-center">{line}</p>)}
      {resume.sections.map((section, i) => (
        <section key={i} className="mt-3">
          <h2 className="border-b border-black text-sm font-bold uppercase">{section.heading}</h2>
          {section.lines.map((line, j) => {
            const label = /skills/i.test(section.heading) ? /^([^,:]{2,40}:)(.*)$/.exec(line) : null;
            return <p key={j} className="mt-1">{label ? <><b>{label[1]}</b>{label[2]}</> : line}</p>;
          })}
          {section.entries.map((entry, j) => (
            <div key={j} className="mt-1.5">
              <p className="font-bold">{entry.title}</p>
              <ul className="list-disc pl-5">
                {entry.bullets.map((bullet, k) => <li key={k}>{bullet}</li>)}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </article>
  );
}
