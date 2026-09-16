import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const script = path.join(repoRoot, "skills/note-publish/scripts/note_publish_config.mjs");
const example = path.join(repoRoot, "skills/note-publish/assets/onboarding-answers.example.json");

function run(args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("status reports not configured before onboarding", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "note-publish-status-"));
  const result = run(["status", "--dir", path.join(root, ".note-publish")]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).status, "not_configured");
});

test("onboarding initializes, validates, and generates a safe scheduler prompt", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "note-publish-init-"));
  const directory = path.join(root, ".note-publish");
  const initialized = run(["init", "--dir", directory, "--answers", example]);
  assert.equal(initialized.status, 0, initialized.stderr);

  const validated = run(["validate", "--dir", directory]);
  assert.equal(validated.status, 0, validated.stderr);
  assert.equal(JSON.parse(validated.stdout).valid, true);

  const config = JSON.parse(fs.readFileSync(path.join(directory, "config.json"), "utf8"));
  assert.equal(config.safety.allow_scheduled_publish, false);
  assert.equal(config.safety.publish_requires_fresh_confirmation, true);

  const prompt = fs.readFileSync(path.join(directory, "scheduled-prompt.md"), "utf8");
  assert.match(prompt, /Do not publish unless/);
  assert.match(prompt, /Use \$note-publish/);
  assert.equal(fs.readFileSync(path.join(directory, ".gitignore"), "utf8"), "*\n!.gitignore\n");
});

test("unsafe scheduling and credential-like fields are rejected", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "note-publish-unsafe-"));
  const answers = JSON.parse(fs.readFileSync(example, "utf8"));
  answers.safety.allow_scheduled_publish = true;
  answers.profile.api_token = "sk-examplecredentialvalue123456789";
  const answersPath = path.join(root, "answers.json");
  fs.writeFileSync(answersPath, JSON.stringify(answers));

  const result = run(["init", "--dir", path.join(root, ".note-publish"), "--answers", answersPath]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /credential-like value is not allowed/);
  assert.match(result.stderr, /credential-like key is not allowed/);
});

function initWith(overrides) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "note-publish-mode-"));
  const answers = JSON.parse(fs.readFileSync(example, "utf8"));
  for (const [key, value] of Object.entries(overrides)) answers[key] = { ...answers[key], ...value };
  const answersPath = path.join(root, "answers.json");
  fs.writeFileSync(answersPath, JSON.stringify(answers));
  const directory = path.join(root, ".note-publish");
  return { directory, result: run(["init", "--dir", directory, "--answers", answersPath]) };
}
const approved = {
  schedule: { deliverable: "published", runner: "gpt_work" },
  safety: { allow_scheduled_publish: true, publish_requires_fresh_confirmation: false },
  workflow: { access_model: "free", outline_approval: "autonomous" },
  thumbnail: { mode: "generate", require_review: false },
};
test("explicitly approved recurring publication validates and generates publication instructions", () => {
  const { directory, result } = initWith(approved);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(run(["validate", "--dir", directory]).status, 0);
  const prompt = fs.readFileSync(path.join(directory, "scheduled-prompt.md"), "utf8");
  assert.match(prompt, /publish within that scope without asking again/);
  assert.match(prompt, /never retry an unknown publication result/);
});
test("publication requires approval and resolved unattended choices", () => {
  for (const override of [
    { ...approved, safety: { allow_scheduled_publish: false } },
    { ...approved, safety: { ...approved.safety, publish_requires_fresh_confirmation: true } },
    { ...approved, workflow: { ...approved.workflow, access_model: "ask_each_time" } },
    { ...approved, thumbnail: { mode: "ask_each_time", require_review: true } },
  ]) {
    const { result } = initWith(override);
    assert.notEqual(result.status, 0);
  }
});
test("standing approval does not silently convert a draft task to publication", () => {
  const { directory, result } = initWith({ ...approved, schedule: { deliverable: "note_draft" } });
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(path.join(directory, "scheduled-prompt.md"), "utf8"), /Do not publish unless/);
});
