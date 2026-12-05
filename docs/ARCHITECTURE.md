# Architecture

Vite builds static TypeScript, HTML and CSS. A Cloudflare Worker serves those assets and the same-origin API. An anonymous run is a Durable Object accessed only through its Worker binding. The browser gets an opaque run ID. A different unguessable bearer secret stays in a strict HttpOnly cookie scoped to that run’s API path and marked Secure in HTTPS. The Worker derives the Durable Object from both values.

- `client/` renders the concept, conversation, progress and authorized replay.
- `src/concept.ts` contains public learning notes and the exercise.
- `src/reference.ts` stays in the Worker bundle.
- `src/tutor.ts` owns assessment labels and flow. `src/provider.ts` adapts server-only inference.
- `src/worker.ts` validates and serializes requests. It stores the derived assessment categories and latest response for duplicate retries. It discards run data after 30 minutes and on reset.

`GET /api/health` checks Worker reachability. `POST /api/run` starts an isolated run. `POST /api/runs/:run/reset` creates its replacement before retiring it. `POST /api/runs/:run/turn` accepts a revision, request UUID and attempt or solution action. It returns the new progress and allowed response. Stale revisions cannot spend an additional turn. The last committed revision can be retried with the same UUID. HTTP checks cover origin, body size and input type. API responses are uncached, and plain DOM text avoids HTML injection.

No login, app analytics, or raw transcript persistence. The provider receives bounded exercise text with compact prior assessment codes. Each browser tab starts an independent run. Its ID stays in page memory. A reload starts fresh, and abandoned runs expire. Recognized personal details are removed at the client before submission and filtered again by the tutor.
