import { describe, expect, it } from "vitest";
import { redact } from "./redact";
import { scoreResume } from "./score";
import { scanSkills } from "./skills";
import { tokenise } from "./text";

const jd = `We need a backend engineer. Required: Java, Spring Boot, PostgreSQL, Docker, Kubernetes, AWS and REST APIs.
You will design scalable services and write unit tests. Scalable services matter to us.`;
const relevant = "Built scalable services in Java and Spring Boot with Postgres, Docker and REST APIs. Wrote unit tests.";
const unrelated = "Chef with a passion for seasonal menus, pastry, kitchen hygiene and managing suppliers.";

const skills = (text: string) => [...scanSkills(text).skills.keys()];

describe("text", () => {
  it("keeps technical tokens whole", () => {
    expect(tokenise("C++, C#, Node.js, .NET and CI/CD.")).toEqual(["c++", "c#", "node.js", ".net", "and", "ci/cd"]);
  });
});

describe("skills", () => {
  it("does not confuse java with javascript", () => {
    expect(skills("JavaScript developer")).toEqual(["JavaScript"]);
  });
  it("resolves aliases", () => {
    expect(skills("k8s")).toEqual(["Kubernetes"]);
    expect(skills("React.js and Postgres")).toEqual(["React", "PostgreSQL"]);
  });
  it("handles ambiguous names", () => {
    expect(skills("Languages: Python, Go, C, R")).toEqual(expect.arrayContaining(["Go", "C", "R"]));
    expect(skills("We go the extra mile in R&D. Express yourself. Go ahead and apply.")).toEqual([]);
  });
});

describe("scoring", () => {
  it("is deterministic", () => {
    expect(scoreResume(relevant, jd)).toEqual(scoreResume(relevant, jd));
  });
  it("matches k8s to kubernetes", () => {
    const result = scoreResume("I deploy on k8s", "Kubernetes experience needed")!;
    expect(result.coverage).toBe(100);
  });
  it("never lowers coverage when a missing skill is added", () => {
    const before = scoreResume(relevant, jd)!;
    const after = scoreResume(`${relevant} Also AWS.`, jd)!;
    expect(after.coverage).toBeGreaterThanOrEqual(before.coverage);
  });
  it("gives no extra coverage for keyword stuffing", () => {
    const stuffed = `${relevant} ${"Java Docker ".repeat(50)}`;
    expect(scoreResume(stuffed, jd)!.coverage).toBe(scoreResume(relevant, jd)!.coverage);
  });
  it("scores an unrelated resume well below a relevant one", () => {
    expect(scoreResume(relevant, jd)!.score - scoreResume(unrelated, jd)!.score).toBeGreaterThan(30);
  });
  it("returns null without keywords", () => {
    expect(scoreResume(relevant, "Nice people wanted for a happy office")).toBeNull();
  });
});

describe("redact", () => {
  it("removes contact details and keeps dates", () => {
    const out = redact("a.b@mail.com +91 98765 43210 B.Tech 2024 - 2028, CGPA 8.75");
    expect(out).toBe("[email removed] [phone removed] B.Tech 2024 - 2028, CGPA 8.75");
  });
});
