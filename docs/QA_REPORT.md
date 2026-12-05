# QA report

## Critical trace rejection follow-up

The exact report was reproduced on the local Worker. Inference entered the labelled fallback, whose previous dispositions had no correct outcome. It classified the complete in-scope trace as incorrect and emitted Hint 1. The local app runs with Wrangler `--local`, which disables remote bindings. No project-local provider secret file was present and Wrangler was signed out. This explains the local fallback. Production inference availability was not verified.

The server now parses supported trace forms and checks each bound, midpoint, inspected value, recognized comparison, final index and count against the official reference. Full verification finishes immediately under the normal state rules. Unsupported wording is reported as unverified. Existing authenticated-provider routing runs first.

Verified the original input plus 11 equivalent correct forms, 14 negative cases, a neutral uncertainty path, and mocked primary-provider precedence. The original input independently passed the browser and HTTP flows with one turn, zero hints, Demonstrated Understanding, supporting evidence, one next step and Start New Run. The fallback notice remained visible.

## Phase 2 baseline

Phase 2 compared the browser workspace against commit `e4ea3a1`, reviewed all 13 official pages, and used independent AI, functional/security, and UI reviews.

| Severity | Confirmed finding | Resolution and evidence |
|---|---|---|
| Critical | No critical issue was confirmed in the local and mocked paths audited. | The live deployment and provider remain unverified. |
| High | The unavailable-provider heuristic could credit a contradictory trace as complete and reward numeric off-topic text with a hint. | Phase 2 blocked unsupported mastery claims. The follow-up now grants credit only after the server verifies a complete trace against the official reference. |
| High | Tabs shared one destructive reset cookie, so a stale tab could mutate another run. | Each run has a separate public identifier and path-scoped HttpOnly secret. HTTP cross-run, parallel counters and scoped reset passed. |
| High | Terminal submission scrolled past the replay and focused Start New Run first. | Browser verified focus on Worked solution. The same path focuses Understanding summary for successful completion. |
| Medium | Misconception guidance depended on a broad suggested focus. Some ordinary solution requests were missed, and schema combinations could contradict their own evidence. | Diagnosis-specific progressive prompts, scoped request wording, and cross-field validation. Tutor and provider fixture tests passed. |
| Medium | The conversation showed the learner’s turn only after response. HTML 503 errors could surface parser text, mobile used nested scrolling, and recognized personal details were echoed. | Immediate learner entry, inline loading, retry with one request identity, friendly status, sticky compact exercise array and redaction. Browser exercised all four paths. |
| Low | Input border contrast was about 2.1:1 and replay navigation moved focus to the opposite button at limits. | Border now exceeds 3:1 with its input fill. Browser confirmed replay focus stayed on the final Next button with `aria-disabled` set. |

## Browser evidence

Captured before/after workspace, Concept Card and matched mobile sizes. Captured typed submission, both hints, worked replay, report, reset, loading, error and retry. At 390 × 700 and 666 × 360, the target remained visible during a scrolled interaction and the page had no horizontal overflow. The skip link placed focus at the tutor. The delayed HTTP 503 fixture kept the turn unspent and retry logged the sent message once. A dummy name was omitted from the transcript before it was submitted.

The Concept Card supplied all learning material. Public reference observations are in [Reference analysis](REFERENCE_ANALYSIS.md). Local verification and pending live checks are detailed in the [test report](TEST_REPORT.md).

## Unfold 2.0 frontend redesign

The baseline is commit `9f59cd0`. Captured the original workspace at 1440, 1280, 768, 390 and 360 pixels before modifying the frontend. Captured the redesigned workspace at each matching width. The final browser measurement confirmed no horizontal document overflow and visible target and send controls at all five widths. At 360 pixels, the target remained pinned after the browser moved to the assessment.

| Check | Browser result |
|---|---|
| Exact critical-regression answer at 360 px | One turn, zero hints, Demonstrated Understanding, focus on the assessment and visible reset |
| Hint shortcut | Prefilled an editable question while turn count stayed zero |
| Drawer | Opened on desktop and mobile. Escape closed it and restored focus to Concept Card. |
| Two-hint run | Both hints displayed, and the worked solution was absent before the explicit reveal |
| Authorized replay | Next advanced to step two. Getting Started and Start New Run were available. |
| Clarification | Keyboard submission of a bare index produced one neutral clarification. Following it with the reported correct trace yielded Demonstrated Understanding without hints. |
| Correction after hint | Correct trace after Hint 1 rendered Developing. |
| Loading, fallback and error | Delayed 503 fixture displayed thinking and error states. Retry recorded one learner attempt and one accepted turn. The fallback alert remained identifiable. |
| Representative color contrast | Main text 15.59:1, muted text 8.15:1, subtle text 5.91:1, primary button 11:1, and refined composer boundary 3.52:1. |

The first visual pass left too much space between the opening message and the composer. Reduced the tutor minimum height and prompt length, then remeasured controls at all widths. Strengthened the input edge after checking boundary contrast. The browser pass used the local fallback and a deliberately injected proxy error. The CSS reduced-motion rule was source-checked. Genuine provider and deployment verification remain pending.

Production build, 52 local tutor/provider/fallback cases and seven HTTP checks passed. The tutoring engine, provider adapter and original regression tests are unchanged.

## Phase 3 session integrity

New HTTP tests reproduced two high-severity reliability defects. Reusing a committed idempotency key with a different action returned the original response, and multiple resets against one old run each created a replacement. The Worker now checks the action fingerprint, coalesces identical in-flight attempts, rejects competing attempts, serializes retirement, and checks the expiry timestamp when reading a run. The browser can start fresh after an expired reset. Ten local HTTP checks passed after the fixes.

### Phase 3 grading and resilience

The expanded corpus reproduced a high-severity grading defect: fully formed traces with premature “found,” “stop” or “matches” assertions were credited. The offline verifier now checks those assertions against the matched iteration. The first-pass browser correction left the invalid wording unverified without a hint; the corrected answer earned Demonstrated Understanding and the array remained pinned at 360 px. The interrupted-response fixture returned a truncated successful response after the Worker committed the turn. The retry recovered the result without a duplicate entry or counter increment. See the [test report](TEST_REPORT.md), [AI evaluation](AI_EVALUATION_REPORT.md), [security findings](SECURITY_REPORT.md), and [performance data](PERFORMANCE_REPORT.md).
