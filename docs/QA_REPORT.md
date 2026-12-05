# QA report

## Executed

| Check | Result |
|---|---|
| Frontend and Worker TypeScript, Vite production bundle | Passed locally |
| 15 deterministic tutor cases | Passed. Covers immediate success, equivalent-text forwarding, recovery, partial answers, clarification, terminal reveal, explicit solution on every turn, invalid inputs, overrides, malformed output, provider failure and reset. |
| 5 HTTP tests against Wrangler | Passed. Covers duplicate replay, concurrent revision rejection, HTTP origin and payload validation, static security headers, three-turn limit, reset and retirement. |
| GitHub Actions | The latest implementation commit passed dependency installation, type checks, tutor tests, production build and HTTP checks. |
| Local in-app browser | Exercised the Concept Card dialog, a labelled fallback hint, authorized replay, its end states, summary, reset and keyboard focus. At 390 px there was no horizontal page overflow, and the target was visible before and after reset. |
| Deployment bundle | Wrangler production dry run passed with the asset, Durable Object and Workers AI bindings. |
| Initial live provider and production deployment | Pending. Use `UNFOLD_TEST_URL=<https-url> npm run test:live` once connected. These cases require that fallback remains off. |

## Defects corrected during testing

- Plain polite requests for the worked solution failed before turn three. The anchored recognizer and per-turn tests now cover that phrasing.
- The local Worker initially attempted an authenticated remote binding. The development command now uses Wrangler’s local mode, while production can use the live binding.
- The fallback initially treated a plain sequential-search answer as irrelevant. The classifier now recognizes this diagnosis even when the attempt omits algorithm keywords. Verified in the browser.
