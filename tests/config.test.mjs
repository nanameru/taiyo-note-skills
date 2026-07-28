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
  assert.match(prompt, /Never publish/);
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
  assert.match(result.stderr, /allow_scheduled_publish must be false/);
  assert.match(result.stderr, /credential-like key is not allowed/);
});
