# Recurring runs

## Scheduler-neutral contract

Store desired cadence and behavior in `.note-publish/config.json`. Keep runner-specific scheduling outside the Skill so the same profile works with agent schedules, local cron/launchd, or CI.

Generate `.note-publish/scheduled-prompt.md` with:

```bash
node <skill-dir>/scripts/note_publish_config.mjs scheduled-prompt \
  --dir <project>/.note-publish
```

The scheduler prompt calls this Skill and the saved profile instead of embedding a large copy of the workflow.

## Allowed unattended outputs

- topic ideas;
- source notes;
- an outline;
- a local Markdown draft;
- a note.com draft when the configured runner has authorized note access.

Never publish, send messages, buy anything, change permissions, or expose preview credentials from a recurring run.

## Setup procedure

1. Confirm cadence, timezone, articles per run, expected cost, sources, and output.
2. Confirm whether the runner can access local files and the authenticated note connector.
3. Show the exact scheduled prompt.
4. Ask for approval before creating or enabling the scheduler entry.
5. Run one manual dry run.
6. Record where the schedule is managed and how to disable it.

When a runner lacks note access, fall back to a local draft rather than failing the entire run. When sources are unavailable or insufficient, produce a blocked run report instead of inventing content.

## Run report

Write a small report under `.note-publish/runs/<timestamp>/` containing:

- configured cadence and current run time;
- sources read;
- topic and output created;
- draft and eyecatch paths;
- note article key and preview only when safe to store locally;
- QA status;
- assumptions, blockers, and next human action.
