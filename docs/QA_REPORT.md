# QA report

Phase 2 compared the browser workspace against commit `e4ea3a1`, reviewed all 13 official pages, and used independent AI, functional/security, and UI reviews.

| Severity | Confirmed finding | Resolution and evidence |
|---|---|---|
| Critical | No critical issue was confirmed in the local and mocked paths audited. | The live deployment and provider remain unverified. |
| High | The unavailable-provider heuristic could credit a contradictory trace as complete and reward numeric off-topic text with a hint. | Fallback now provides limited guidance without awarding mastery or adding verified rubric evidence. Regression tests passed. |
| High | Tabs shared one destructive reset cookie, so a stale tab could mutate another run. | Each run has a separate public identifier and path-scoped HttpOnly secret. HTTP cross-run, parallel counters and scoped reset passed. |
| High | Terminal submission scrolled past the replay and focused Start New Run first. | Browser verified focus on Worked solution. The same path focuses Understanding summary for successful completion. |
| Medium | Misconception guidance depended on a broad suggested focus. Some ordinary solution requests were missed, and schema combinations could contradict their own evidence. | Diagnosis-specific progressive prompts, scoped request wording, and cross-field validation. Tutor and provider fixture tests passed. |
| Medium | The conversation showed the learner’s turn only after response. HTML 503 errors could surface parser text, mobile used nested scrolling, and recognized personal details were echoed. | Immediate learner entry, inline loading, retry with one request identity, friendly status, sticky compact exercise array and redaction. Browser exercised all four paths. |
| Low | Input border contrast was about 2.1:1 and replay navigation moved focus to the opposite button at limits. | Border now exceeds 3:1 with its input fill. Browser confirmed replay focus stayed on the final Next button with `aria-disabled` set. |

## Browser evidence

Captured before/after workspace, Concept Card and matched mobile sizes. Captured typed submission, both hints, worked replay, report, reset, loading, error and retry. At 390 × 700 and 666 × 360, the target remained visible during a scrolled interaction and the page had no horizontal overflow. The skip link placed focus at the tutor. The delayed HTTP 503 fixture kept the turn unspent and retry logged the sent message once. A dummy name was omitted from the transcript before it was submitted.

The Concept Card supplied all learning material. Public reference observations are in [Reference analysis](REFERENCE_ANALYSIS.md). Local verification and pending live checks are detailed in the [test report](TEST_REPORT.md).
