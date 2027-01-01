# ResumeFit

Compares a resume with a job description. Code calculates the score; the LLM only explains it.

Deployed at : [ResumeFit](https://resumefit-dun.vercel.app/)

## How it works

```
Browser: PDF -> pdf.js -> text
Server:  validate -> rate limit -> scoring engine -> Gemini feedback
Browser: score, keywords, feedback, history (localStorage)
```

**Score** = 60% keyword coverage + 40% lexical similarity.

- **Keywords:** about 70 software skills (with aliases) found in the JD, plus other words it uses at least twice. Weight = base × (1 + ln count), base 2.5 for skills and 1 otherwise. Top 30.
- **Coverage:** weighted share of those keywords found in the resume.
- **Lexical similarity:** cosine of log term-frequency vectors, where 0.5 counts as 100.

The same text and JD give the same score for the same version of the code.

**Tailored resume:** reorders your own skills, bullets and projects by relevance and prints them in one template. It runs in the browser, adds no words and uses no AI.

**Create a resume:** a form that fills the same template. Optionally, Gemini drafts it from rough notes; code then drops skills that are not in the notes and flags new numbers. It cannot catch every invented claim, so review the draft.

## Run on your laptop

Needs Node.js 22.12 or newer (the current LTS is fine).

```bash
npm install
npm test
npm run dev      # http://localhost:3000
```

For AI feedback, copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`. Restart the server afterwards. The app works without a key, with scores only.

## Deploy on Vercel (free Hobby plan)

1. Push this folder to a GitHub repository. `.env.local` is ignored by `.gitignore`.
2. In Vercel, import the repository.
3. Add the environment variable `GEMINI_API_KEY`, then deploy.

## Limitations

- Compares words, not meaning. It is not a real applicant tracking system.
- The weights and the 0.5 threshold are hand-picked and have not been validated.
- Repeating a skill does not raise coverage, but it can change lexical similarity. Listing skills you lack raises the score.
- Ambiguous names (Go, C, R) are only found in lists or phrases such as "golang".
- Only emails and phone numbers are removed before text goes to Gemini. Names, addresses and links are still sent.
- The rate limit (10 per minute per IP) is kept in memory, so it is best effort on serverless hosting.
- Scanned (image-only) PDFs are not supported.
