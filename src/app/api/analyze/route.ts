import { z } from "zod";
import { limited } from "@/lib/limit";
import { getFeedback } from "@/lib/llm";
import { scoreResume } from "@/lib/score";

export const maxDuration = 60;

const text = z.string().min(100).max(20_000);
const Body = z.object({ resumeText: text, jdText: text });

const error = (message: string, status: number) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  if (limited(request)) return error("Too many requests. Wait a minute and try again.", 429);

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return error("The resume and job description must each be 100 to 20,000 characters.", 400);

  const { resumeText, jdText } = body.data;
  const result = scoreResume(resumeText, jdText);
  if (!result) return error("No keywords found. Paste the full job description, including required skills.", 422);

  return Response.json({ ...result, ...(await getFeedback(resumeText, jdText, result)) });
}
