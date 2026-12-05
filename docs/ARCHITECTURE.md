# Architecture

Vite builds static TypeScript, HTML and CSS. A Cloudflare Worker serves those assets and the same-origin API. An anonymous run is a Durable Object accessed only through its Worker binding. The Worker keeps an unguessable identifier in a strict HttpOnly cookie marked Secure in HTTPS.

- `client/` renders the concept, conversation, progress and authorized replay.
- `src/concept.ts` contains public learning notes and the exercise.
- `src/reference.ts` stays in the Worker bundle.
- `src/tutor.ts` owns assessment labels and flow. `src/provider.ts` adapts server-only inference.
- `src/worker.ts` validates and serializes requests. It stores the derived assessment categories and latest response for duplicate retries. It discards run data after 30 minutes and on reset.

`GET /api/health` checks Worker reachability. `POST /api/run` rotates the run cookie and retires the previous run. `POST /api/turn` accepts a revision, request UUID and attempt or solution action. It returns the new progress and allowed response. Stale revisions cannot spend an additional turn. The last committed revision can be retried with the same UUID. HTTP checks cover origin, body size and input type. API responses are uncached, and plain DOM text avoids HTML injection.

No login, app analytics, or raw transcript persistence. The provider receives bounded exercise text with compact prior assessment codes. The Cookie applies to the current site, so use a fresh browser profile or context for independently active concurrent evaluations.
