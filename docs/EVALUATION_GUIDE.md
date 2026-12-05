# Evaluation guide

## Suggested three-minute demonstration

1. Open Unfold in a fresh browser. Point out the fixed array, target, five trace requirements and supplied Concept Card.
2. Explain an incorrect sequential search. Show the specific midpoint question. Repeat the misconception to show the more explicit floor-average hint. Explain the complete trace for Developing when live inference is available.
3. Start a new run, submit a complete trace and confirm Demonstrated Understanding with no hint. Start another run for an off-topic redirect or simply request Show solution. Inspect the replay and one next step.

For a three-turn unsuccessful scenario, submit three distinct incorrect attempts. Before turn three, no worked solution should appear. An explicit request spends one turn, ends the run and shows Getting Started. Empty input is intentionally submit-enabled because it counts under the official rules.

## Local checks

Run `npm run dev`, then run `npm test` and `UNFOLD_TEST_URL=http://127.0.0.1:8787 npm run test:http`. Local inference failures use the visible Temporary fallback notice. The fallback verifies complete traces in supported formats and identifies uncertain traces as unverified.

## Live release checks

1. Deploy the reviewed commit from the participant’s Cloudflare Workers Free account before the official freeze, using the existing [README instructions](../README.md).
2. Set `UNFOLD_TEST_URL` to the HTTPS demo origin, then run `npm run test:live` and `npm run test:http`. The live semantic suite asserts that the fallback flag stays off. Check model or quota failure before diagnosing prompt quality.
3. Open the production link in a private browser. Try a correct trace, two-hint flow, explicit reveal, reset, and a mobile viewport. Check that the repository and demo work without judge credentials. Use the organizer’s portal for the single official submission.
