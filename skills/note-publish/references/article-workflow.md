# Article workflow

## Inputs

Load the saved profile, then combine it with the current request. A current request may override preferences for one article without rewriting the profile.

Record:

- topic and reader problem;
- desired reader outcome;
- allowed source material;
- access model;
- target length and voice;
- required links, media, or calls to action;
- unsupported or unverified claims.

## Research

- Prefer user-provided sources and primary sources.
- Browse for facts that may have changed, including product behavior, pricing, laws, release details, and commands.
- Keep source URLs with the local draft.
- Separate sourced facts, user experience, and inference.
- Never fabricate personal experience, results, quotations, metrics, or endorsements.

## Outline

Use a reader journey rather than a transcript dump:

1. Reader problem and why it matters.
2. Core insight.
3. Explanation or evidence.
4. Practical steps or examples.
5. Failure modes and cautions.
6. Next action.

In `interactive` mode, show the proposed title, promise, and H2/H3 outline and wait. In `autonomous` mode, continue to a complete draft and list assumptions in the run report.

## Draft and revision

- Lead with the reader's situation, not a generic greeting.
- Use concrete steps, examples, and decision criteria.
- Keep paragraphs short enough for mobile reading.
- Use headings that communicate value without exaggerated claims.
- Place citations or links close to the supported claim.
- Add diagrams or screenshots only when they materially improve understanding.
- Remove repetition, unsupported certainty, placeholders, raw research notes, and internal instructions.
- Follow note-compatible Markdown supported by the active connector. Inspect preview rendering instead of assuming every Markdown extension works.

## Access model

Support `free`, `paid`, `member`, and `ask_each_time`.

- Resolve membership plans and magazines from the authenticated account at runtime.
- Ask for the exact price before applying paid settings.
- Place a paid separator only after enough free context for an informed purchase decision.
- Never reuse a plan key, username, price, or article setting from another account.

## Outputs and QA

Always save a local Markdown source before a remote write. When note tools are available and allowed, create or update a note draft and upload approved media.

Check:

- title and reader promise agree;
- configured length and voice are respected;
- sources support unstable claims;
- no private data, credentials, internal prompts, or unfinished placeholders remain;
- eyecatch is exactly 1280×670 and readable;
- editor and preview URLs correspond to the current draft;
- paid/member settings match the current user decision;
- publication follows the user’s explicit one-off or standing authorization; draft-only requests remain unpublished.

Return a concise run report with local paths, article key, editor/preview URL when available, access settings, sources, QA findings, and the exact next human action.
