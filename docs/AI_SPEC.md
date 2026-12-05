# AI tutor

The system prompt includes the exact Concept Card, reference trace, complete-answer criteria and definitions of known misconceptions. Learner text enters a distinct user message as JSON data. The model evaluates equivalent reasoning and receives previous assessment categories and hint focus. Provider configuration is exclusively server-side.

The validated response contains correctness, misconception, demonstrated skills, missing skills, hint focus and style, and a single next-step code. Skills must form a consistent partition. The server composes the hint and assessment from card-grounded phrases using those fields. This lets the model personalize feedback and avoids forwarding arbitrary model text, private prompts or reference steps. The first hint is a focused question with an optional misconception-specific cue. The second adds a bounded procedural cue. A clarification uses fixed, clue-free wording.

The server checks explicit reveal intent separately and never takes reveal authorization from the model. It validates state, counters, inputs and model output before rendering. Empty submissions, common overrides and common personal details are filtered locally. The model handles other out-of-scope inputs. General-purpose personal-data detection remains incomplete, so the UI requests exercise reasoning only.

If inference fails, limited heuristic feedback carries a Temporary fallback label. The fallback is deliberately conservative and understands fewer equivalent phrasings. On successful inference the heuristics are unused. Groq supports strict JSON schema. Workers AI provides a schema-shaped response with application-side validation.
