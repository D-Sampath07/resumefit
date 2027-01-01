# Progress

## Done
- Phases 1-4: scoring engine and tests, API route, UI with PDF extraction, redaction and Gemini feedback.
- README written. `npm test` and `npm run build` pass.
- Browser test at phone width, without a key and with a mocked Gemini reply.

## Next
- Test with a real `GEMINI_API_KEY` and a real resume.
- Deploy to Vercel and check the live URL.
- Compare the ranking of about 10 resumes with a human ranking.

## Known problems / notes
- The real Gemini API has not been called yet.
- TypeScript is pinned to 5.x.
