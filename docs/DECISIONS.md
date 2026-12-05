# Decisions

- **Vite and browser TypeScript.** The single-view workspace needs a small client. Using a framework would add runtime and dependencies without simplifying the interaction.
- **Cloudflare Workers Free.** A single deployment serves the frontend, private API and durable per-run state. The small TTL-bound store is required to coordinate duplicate and concurrent requests across isolates. A client token alone cannot prevent replay.
- **Workers AI by default in production, optional Groq.** Bundled inference uses the user’s own Cloudflare account. Groq provides strict structured outputs with an optional server secret. Verify current account allowances before deployment.
- **Constrained phrase composition.** The model identifies gaps and selects response components. The Worker assembles those components so generated text cannot expose the prompt or reference trace.
- **Flow edges.** A final invalid input spends turn three, receives its redirect and triggers the terminal solution. A clarification only asks for elaboration and leaves one hint available. Equivalent trace descriptions are accepted. The supplied correct sample does not require separate theoretical statements.
- **Scope.** Optional code execution and multilingual tutoring are deferred. The worked solution uses learner-controlled replay with no pre-reveal controls.
