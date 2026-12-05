# Unfold

Unfold is a guided learning companion for the PromptWars Binary Search Concept Card. Learners explain a search trace in a dark workspace with a Concept Card drawer, receive targeted Socratic guidance and leave with one next step.

## Run locally

Requires Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8787. The local Worker runs without cloud login. To exercise live Groq inference locally, copy `.dev.vars.example` to `.dev.vars` and set `GROQ_API_KEY` there. Leave `DISABLE_AI=false`. Without provider access, supported tutoring submissions use the clearly labelled temporary fallback.

```sh
npm run lint
npm test
npm run build
UNFOLD_TEST_URL=http://127.0.0.1:8787 npm run test:http
```

The HTTP suite expects a running app and exercises the actual Worker API with anonymous cookies. Use `UNFOLD_TEST_URL=<https-url> npm run test:live` against a deployment with live inference to verify semantic grading.

## How it works

TypeScript and Vite render the workspace. The Cloudflare Worker serves it and a same-origin API. A Durable Object serializes each independently scoped browser run, deduplicates a retried submission and clears state on reset or after 30 minutes.

The model prompt contains the official card, reference answer, scoring rubric and misconception definitions. Learner text is supplied separately as untrusted data. Validated JSON identifies correctness, evidence, gaps and a proposed hint and next action. The Worker builds responses from bounded card-grounded language and exclusively controls state transitions.

Each submission spends one of three turns. A correct answer finishes immediately. A turn-one clarification is neutral and leaves room for one hint. Otherwise there are at most two progressive hints. An explicit solution request or an unsuccessful final turn reveals the worked solution and produces one assessment with one next action. Start New Run clears the conversation and assessment.

## Deploy on Cloudflare Workers Free

1. Authenticate with `npx wrangler login` on a Workers Free account with Workers AI enabled.
2. Run `npm run deploy`. The account-scoped Workers AI binding handles generation. To use Groq instead, set its key with `npx wrangler secret put GROQ_API_KEY` using a free Groq project.
3. Open the printed HTTPS URL in a new browser context. Check a correct trace, a misconception-specific hint and an explicit reveal. Confirm that the fallback label does not appear when the live provider is available.

Do not paste credentials into chat or commit local environment files. See the [official traceability matrix](docs/REQUIREMENT_MATRIX.md), [AI specification](docs/AI_SPEC.md), [test report](docs/TEST_REPORT.md) and [evaluation guide](docs/EVALUATION_GUIDE.md). [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Groq rate limits](https://console.groq.com/docs/rate-limits)

## Known limitations

Generative assessment can misclassify ambiguous prose. Guidance uses model-selected components from a constrained vocabulary to protect prompt and solution access. The temporary fallback verifies complete traces in supported formats and reports other wording as unverified. Sessions expire after 30 minutes and reset when the page reloads. The app is English-only and has no code execution.

## Submission description

Unfold is a Binary Search tutor that helps learners explain how a search works. A generative model evaluates written reasoning against the official Concept Card, identifies misconceptions and missing steps, and selects a focused hint or one next action. The application enforces three learner turns, at most two progressive hints and one neutral clarification. It reveals the worked solution only after a valid request or an unsuccessful final turn. Learners receive an evidence-based understanding label and can start a fresh run. The fixed exercise stays visible on desktop and mobile, and a step-by-step replay explains the worked solution after reveal.
