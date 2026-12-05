# Phase 3 AI evaluation

The corpus contains 26 correct explanations and 32 incomplete, incorrect or contradictory explanations derived from the same official trace. It includes prose, formulas, Markdown tables, bullets, word numbers, case, spacing, typos, wrong bounds, premature termination and wrong inspection counts. The original learner report remains a regression.

With inference disabled, the verifier credited 24 of the 26 complete explanations. It disclosed uncertainty without spending a hint on two valid explanations outside its grammar. All 32 negative cases withheld full credit. Three premature-success forms originally passed because termination words were treated as filler. The verifier now checks those claims in sequence. Table decisions and bullet syntax are also checked.

The 21 multi-turn fixtures validate counters, protected reveals, neutral clarification, labels and the single evidence-based recommendation under mocked dispositions. Provider fixtures cover timeouts, 429, 503, interrupted transport, malformed and empty output. These checks establish application behavior. Actual semantic judgement, context retention and consistency still require a configured provider.

Run `UNFOLD_TEST_URL=<verified-origin> npm run test:live` for the representative live suite. After confirming remaining quota, opt in to the full corpus with `UNFOLD_LIVE_CORPUS=1` or the three repetitions per representative input with `UNFOLD_LIVE_REPEAT=1`. The suite requires fallback to remain off on actual evaluator turns. No live calls were verified in this phase.
