# Test report

| Test class | Command or method | Result |
|---|---|---|
| Tutor state and judgement fixtures | `npm test`, [tutor tests](../tests/tutor.test.ts) | 21 passed. Includes labels, correct and partial dispositions, neutral clarification, both hints, scoped solution requests, empty and injection-style inputs, malformed judgements, reset and terminal limits. Judgement fixtures do not measure language understanding. |
| Mocked provider adapters | `npm test`, [provider tests](../tests/provider.test.ts) | 3 passed. Verified the assessment request shape, trust separation and strict schema, invalid JSON/quota handling, and omission of provider metadata. |
| Temporary fallback | Subset of tutor and mocked-adapter cases plus browser | 28 regression checks passed. The reported trace and 11 variants were verified, 14 negative traces withheld credit, an ambiguous attempt spent zero hints, and a mocked successful provider result took precedence. Numeric and long irrelevant inputs redirected, and sequential-search hints progressed. Temporary fallback notice observed. |
| Worker HTTP | `UNFOLD_TEST_URL=http://127.0.0.1:8787 npm run test:http` | 7 passed. The exact reported trace terminated with one turn and zero hints. Also verified concurrent revisions, duplicate replay, per-tab isolation and cross-run denial, reset, fourth-turn rejection, origin, payload size and security headers. |
| Build and type checks | `npm run build` | Passed for frontend and Worker. |
| Browser and failure fixture | Desktop, mobile, delayed HTML 503 followed by retry | Passed the exercised flows. Independently pasted the exact reported trace and checked its label, zero hints, explanation, next step, reset action and fallback notice. See [QA notes](QA_REPORT.md) for exact observations. |
| Genuine provider | `UNFOLD_TEST_URL=<deployed-origin> npm run test:live` | 14 cases prepared. Pending a live provider. The suite checks a complete table, equivalent prose, ambiguity, partial and contradictory answers, diagnostic cues, transitions and guarded actions. Cases that require semantic evaluation assert absence of fallback. |

## Adversarial scope

The local evidence covers attempted rule and role changes, prompt extraction, mixed override-plus-reveal requests, malformed model responses, unrelated numeric questions, excessive payloads, wrong origin, stale revisions, replayed IDs and wrong run credentials. No tested attempt spent a fourth turn, escaped an enforced hint budget or received a premature worked trace. Genuine classification of open-ended language is still an external dependency.

## Phase 3 regression results

- **155 local cases passed** with `npm test`: 21 existing state/assessment tests, 28 existing fallback regressions, five mocked provider tests, 58 semantic corpus cases, 21 multi-turn judgement fixtures and 22 defensive input fixtures.
- **13 HTTP cases passed** with `UNFOLD_TEST_URL=http://127.0.0.1:8787 npm run test:http`. New cases cover conflicting retries, reset authorization and races, bursts, malformed/oversized input and bundle inspection.
- **Browser** verified five widths, Concept Card focus return, mobile early-stop correction with zero hints, independent tabs, text-only rendering, disabled submission/reveal controls during a pending result, interrupted-response retry and ten repeated resets.
- **Performance** completed 424 load requests across 91 sessions and 296 endurance requests across 110 sessions, with zero failed requests. See [measurements](PERFORMANCE_REPORT.md).
- See the [offline and live evaluation results](AI_EVALUATION_REPORT.md) and [security report](SECURITY_REPORT.md). The production build passed. Live and cross-engine results remain pending.
