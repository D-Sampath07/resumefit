import { describe, expect, it } from "vitest";
import { parseResume, tailor } from "./tailor";

const text = `A. STUDENT
someone@mail.com | City
SUMMARY
Student who programs
in Java.
TECHNICAL SKILLS
Languages: C, Java, Python
Tools: Git, Docker
EXPERIENCE
Intern, Example Co | 2026
• Wrote documentation for the
team.
• Built services in Java with Docker.
PROJECTS
Robot arm | ESP32
• Printed the parts.
Web app | React
• Built a React front end.`;

const keywords = ["Java", "Docker", "React"].map((term) => ({ term, weight: 2.5 }));

describe("tailor", () => {
  const original = parseResume(text);
  const result = tailor(original, keywords);
  const words = (r: unknown) => JSON.stringify(r).match(/[A-Za-z0-9]+/g)!.sort();

  it("parses wrapped lines and entries", () => {
    expect(original.sections[0].lines).toEqual(["Student who programs in Java."]);
    expect(original.sections[2].entries[0].bullets[0]).toBe("Wrote documentation for the team.");
    expect(original.sections[3].entries).toHaveLength(2);
  });
  it("puts relevant items first", () => {
    expect(result.sections[1].lines).toContain("Languages: Java, C, Python");
    expect(result.sections[2].entries[0].bullets[0]).toBe("Built services in Java with Docker.");
    expect(result.sections[3].entries[0].title).toBe("Web app | React");
  });
  it("adds and removes nothing", () => {
    expect(words(result)).toEqual(words(original));
  });
});
