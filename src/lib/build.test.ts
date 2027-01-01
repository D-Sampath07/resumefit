import { describe, expect, it } from "vitest";
import { buildResume, EMPTY_FORM } from "./build";

describe("buildResume", () => {
  it("leaves out empty sections", () => {
    expect(buildResume(EMPTY_FORM).sections).toEqual([]);
  });
  it("turns each line into a bullet", () => {
    const resume = buildResume({ ...EMPTY_FORM, projects: [{ title: "App", bullets: "- Built it\n\nShipped it" }] });
    expect(resume.sections[0].entries[0].bullets).toEqual(["Built it", "Shipped it"]);
  });
});
