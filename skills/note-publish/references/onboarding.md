# First-use onboarding

Use this flow when `.note-publish/config.json` does not exist or the user asks to reconfigure the Skill.

## 1. Explain the boundary

Tell the user:

- setup saves writing and operating preferences locally;
- installation itself cannot execute arbitrary setup code, so onboarding starts on the first Skill invocation;
- recurring jobs can create ideas, outlines, local drafts, or note drafts;
- publication can use an explicit one-off request or standing authorization for recurring publication;
- credentials and cookies are never stored in the profile.

## 2. Ask in short batches

Ask only unanswered questions. Prefer two or three related questions per batch.

### Content

- What topics should the workflow cover?
- Who is the reader and what should they be able to do afterward?
- What sources may it read: user prompts, local folders, URLs, RSS, transcripts, or another approved source?
- What topics, claims, sources, or expressions are prohibited?

### Writing

- Language, voice, approximate length, and preferred structure.
- Whether outline approval is required every time or an unattended run may continue to a draft.
- Default output: local Markdown, a note.com draft, or explicitly authorized publication.
- Default tags and access model. Use `ask_each_time` when uncertain.

### Thumbnail

- Choose `generate`, `template`, `source`, or `ask_each_time`.
- Collect visual direction, palette, reference assets, text policy, and review requirement.
- Never copy another creator's identity or use an unlicensed asset.

### Recurring work

- Manual, daily, weekly, or a custom cadence.
- Days, local time, timezone, number of articles, desired deliverable, and missed-run behavior.
- Runner preference: current agent scheduler, local cron/launchd, CI, or manual.
- If the user is unsure, keep scheduling disabled and still finish the rest of setup.

## 3. Confirm before saving

Show a compact summary with:

- topics and reader;
- sources and exclusions;
- writing and approval mode;
- thumbnail mode;
- cadence and deliverable;
- publication boundary.

Correct misunderstandings before writing the profile.

## 4. Save and validate

Copy `assets/onboarding-answers.example.json`, replace its values with confirmed answers, then run:

```bash
node <skill-dir>/scripts/note_publish_config.mjs init \
  --dir <project>/.note-publish \
  --answers <answers.json>

node <skill-dir>/scripts/note_publish_config.mjs validate \
  --dir <project>/.note-publish
```

Delete the temporary answers file if it contains information the user does not want retained. The saved directory contains its own `.gitignore`.

If scheduling is enabled, generate the reusable prompt:

```bash
node <skill-dir>/scripts/note_publish_config.mjs scheduled-prompt \
  --dir <project>/.note-publish
```

Use the user’s existing schedule authorization. Ask only for missing cadence, action, cost scope, or stop behavior.
