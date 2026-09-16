---
name: note-publish
description: Set up and run a reusable note.com publishing workflow. Use when a user wants to configure note topics, audience, sources, writing style, recurring article creation and authorized publication, thumbnail rules, or access settings; write, research, revise, or format a note article; create a local or note.com draft; or prepare an explicitly approved publication. On first use, run onboarding before article work.
---

# Note Publish

Build useful note.com articles from a saved, account-neutral publishing profile. Keep planning, writing, thumbnails, scheduling, note drafts, and publication safety in one workflow.

## Start Every Run

1. Locate the working project and run:

```bash
node <skill-dir>/scripts/note_publish_config.mjs status --dir <project>/.note-publish
```

2. If the status is `not_configured`, run the onboarding workflow in [references/onboarding.md](references/onboarding.md). Do not skip onboarding by inventing preferences.
3. If configured, load the profile with `show` and follow it unless the user gives a one-run override.
4. Treat authentication data, cookies, tokens, and preview secrets as runtime-only. Never save them in the profile or repository.

## Route the Request

- Initial setup or configuration change: read [references/onboarding.md](references/onboarding.md).
- Article planning, research, writing, revision, or note draft creation: read [references/article-workflow.md](references/article-workflow.md).
- Eyecatch or thumbnail work: read [references/thumbnail-workflow.md](references/thumbnail-workflow.md).
- Recurring or unattended runs: read [references/scheduling.md](references/scheduling.md).

Read only the references needed for the current request. During a first setup, read all four because onboarding collects every category.

## Core Workflow

1. Load the saved profile and current request.
2. Collect only the allowed sources. Verify unstable technical or factual claims against current primary sources.
3. Choose a topic and reader promise.
4. Produce an outline.
   - In `interactive` mode, stop for outline approval.
   - In `autonomous` mode, continue to a draft and clearly label assumptions.
5. Write and revise the complete article using the configured voice, length, structure, and exclusions.
6. Create the configured eyecatch, normalize it to exactly `1280×670`, and inspect it.
7. Save a local Markdown draft. If a compatible note connector is available and the configured result is `note_draft`, create or update a note draft.
8. For an explicitly authorized publication, complete QA and publish within the approved scope. Return the verified public URL. Otherwise return the title, draft location, note editor/preview URL when available, sources, eyecatch path, QA result, and remaining human decision.

## Note Operation Rules

- Discover available note tools at runtime. Common capabilities include authentication check, draft creation/update, image upload, preview retrieval, plan listing, paid separator setup, and publishing.
- Work only with an account the user is authorized to operate.
- Resolve magazines and membership plans from the active account. Never embed account IDs, plan keys, usernames, or fixed prices in this Skill.
- Ask for price and paid/member settings when relevant. Do not infer them from another user or prior account.
- If note tools are unavailable, finish local Markdown and assets, then report the missing capability. Do not claim a remote draft exists.
- Preserve the returned article key and verify the preview after major updates.

## Publication Gate

Publish when the user explicitly requests publication, including standing authorization for recurring runs. User instructions take precedence over this Skill's default draft workflow. Do not ask again for an unchanged, already authorized scope.

For recurring publication, record the approved destination account, topics, cadence, articles per run, access model, and price/plan when applicable in the runner instructions or saved profile. Set `schedule.deliverable=published`, `safety.allow_scheduled_publish=true`, and `safety.publish_requires_fresh_confirmation=false` only when the user requests this mode. Resolve outline and thumbnail preferences for autonomous execution. Existing draft-only profiles remain draft-only until the user changes them.

Ask only for missing decisions or a material expansion of the authorized scope. Check content, rendering, access settings, and duplicates before publication. Do not invent experience or publish on failed authentication. If a publication result is unknown, verify read-only before any further write; do not blindly retry.

## Configuration Commands

```bash
node <skill-dir>/scripts/note_publish_config.mjs init \
  --dir <project>/.note-publish \
  --answers <answers.json>

node <skill-dir>/scripts/note_publish_config.mjs validate \
  --dir <project>/.note-publish

node <skill-dir>/scripts/note_publish_config.mjs scheduled-prompt \
  --dir <project>/.note-publish
```

Use `assets/onboarding-answers.example.json` as the answer shape. The script stores local preferences in `.note-publish/config.json`, creates a scheduler-safe prompt, and places run artifacts under `.note-publish/runs/`.
