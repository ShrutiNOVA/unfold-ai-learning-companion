# Phase 3 performance

On December 5, 2026, the loopback Wrangler Worker and its Durable Objects served static assets and real HTTP requests with inference disabled. The harness alternated correct traces, three unsuccessful attempts and explicit reveals, checked counters and labels, then reset each session. Run with `UNFOLD_LOCAL_NO_AI=1 npm run test:load` after starting a local Worker with `--var DISABLE_AI:true`. Use `npm run test:load -- --endurance` with the same environment for the paced test.

| Simultaneous sessions | Successful requests | p50 ms | p95 ms | Requests/s |
|---:|---:|---:|---:|---:|
| 1 | 4/4 | 11.75 | 40.12 | 52.1 |
| 5 | 24/24 | 15.80 | 21.84 | 254.7 |
| 10 | 46/46 | 32.03 | 45.69 | 273.8 |
| 25 | 116/116 | 76.27 | 125.60 | 277.4 |
| 50 | 234/234 | 95.18 | 149.21 | 410.7 |

The separate endurance process completed 110 consecutive sessions and 296 successful requests over 657.7 s, with p50 12.02 ms and p95 19.80 ms. Harness RSS was 64 MiB at the end and was approximately 56–64 MiB between runs 20 and 110. This measures the harness process. Worker heap and long-term storage reclamation were not measured. In a separate browser exercise, the DOM returned to 148 elements and one welcome message across ten resets, with no recorded browser errors. Three local reload-to-ready observations were 157, 145 and 141 ms. These are automation timings and do not measure Web Vitals.

The production build produced 1.59 kB HTML, 4.41 kB CSS and 4.33 kB JavaScript, gzip sizes. Fonts are system fonts. The in-app browser passed horizontal-overflow checks at 1440, 1280, 768, 390 and 360 px. A Chrome browser session was unavailable and Safari automation timed out. Lighthouse, cross-engine compatibility, CLS and INP remain unmeasured.

Eligible turns make one inference request. Clear invalid inputs and explicit solution actions bypass inference. The prompt includes the Concept Card, rubric, current attempt and bounded prior evidence. Model output is capped at 500 Workers AI tokens or 1,024 Groq completion tokens. Duplicate in-flight requests share one operation and exact retries reuse the latest response. The last result and counters expire after 30 minutes. Local timings and simulated traffic do not establish deployed capacity.

Cloudflare documents up to 100,000 Workers Free requests per day and 10,000 Workers AI neurons per day. Free SQLite-backed Durable Objects have their own request, compute and storage limits. These account-level limits are shared across usage. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
