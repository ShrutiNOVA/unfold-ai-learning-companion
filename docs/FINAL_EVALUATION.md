# Final evaluation

Evidence-led self-assessment using the eight judging categories on official pages 11–12.

| Category | Evidence | Remaining limitation |
|---|---|---|
| Problem Alignment and Learning Experience | Supplied exercise throughout the run. Three-turn trajectory with a neutral clarification option, progressively informative guidance, authorized solution and one next step. | Live judgement of previously unseen prose remains unverified. |
| AI and Prompt Design | Official rubric separates initial range, inspected middles, boundary updates, final index and count. The model emits bounded assessments. Targeted guidance distinguishes search direction, midpoint errors and counting. | Model choice, structured output conformance and prompt behavior await real inference. Offline credit requires a complete trace verified against the official reference. |
| Code Quality and Architecture | Browser, tutor state machine and provider adapter are separate. A Durable Object serializes each isolated run. | Reload creates a fresh run, and sessions expire after 30 minutes. |
| Security and Privacy | Server-only credentials and reference, origin and payload validation, kept secrets out of static assets, and typed model output. No app analytics or stored raw transcript. | Automated privacy recognition is heuristic. The provider receives unrecognized submitted exercise text when inference is enabled. |
| Testing and Reliability | 52 local tutor, adapter and fallback tests, seven HTTP cases, desktop/mobile browser evidence, and a reproducible delayed failure fixture. | Genuine provider and production environment checks are pending. |
| Accessibility and Usability | Keyboard skip and terminal focus, reduced motion, visible budgets, contrast improvements, and pinned mobile array. | Verified representative keyboard and viewport behavior. Full assistive technology conformance was outside this pass. |
| Deployment and Live Demonstration | Public commit history and a tested local demo. Live test suite and release checks documented. | Public no-login demo and live-provider results remain with the participant. |
| Documentation and Clarity | README, official traceability, architecture, AI spec, tests and evaluation guide. | Add the final public demo URL after the participant verifies it. |

See [requirement coverage](REQUIREMENT_MATRIX.md), [test evidence](TEST_REPORT.md) and the [demonstration checklist](EVALUATION_GUIDE.md).

## Phase 3 update

Local regression coverage, concurrency, retries and performance were exercised against the existing redesigned workspace. The premature-termination grading defect and two session integrity defects were fixed. The [test report](TEST_REPORT.md) separates browser, HTTP, deterministic, mocked and genuine-provider evidence. Production readiness still depends on genuine provider results and an anonymous public demonstration.
