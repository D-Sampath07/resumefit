import { describe, expect, it } from "vitest";
import { checkDraft, type Draft } from "./draft";

const draft: Draft = {
  summary: "Student.",
  education: [],
  skills: [{ label: "Tools", items: ["Python", "Kubernetes", "FreeCAD", "AWS"] }],
  experience: [],
  projects: [{ title: "Robot", bullets: ["Cut cost by 40%"] }],
};

describe("checkDraft", () => {
  const { fields, warnings } = checkDraft(draft, "i know python and freecad, built a robot");

  it("drops skills the user never mentioned", () => {
    expect(fields.skills).toBe("Tools: Python, FreeCAD");
    expect(warnings[0]).toContain("Kubernetes, AWS");
  });
  it("reports invented numbers", () => {
    expect(warnings[1]).toContain("40");
  });
});
