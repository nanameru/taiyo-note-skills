#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const VERSION = 1;
const COMMANDS = new Set(["status", "init", "validate", "show", "scheduled-prompt"]);
const SECRET_KEY = /(password|passwd|cookie|secret|token|api[_-]?key|webhook|credential)/i;
const SECRET_VALUE = /\b(sk-[A-Za-z0-9_-]{16,}|gh[opusr]_[A-Za-z0-9_]{20,}|Bearer\s+[A-Za-z0-9._-]{16,})\b/i;

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (!arg.startsWith("--")) throw new Error(`Unknown argument: ${arg}`);
    const key = arg.slice(2);
    const value = rest[index + 1];
    if (!value || value.startsWith("--")) {
      options[key] = true;
    } else {
      options[key] = value;
      index += 1;
    }
  }
  return { command, options };
}

function configPaths(rawDir) {
  const directory = path.resolve(rawDir || path.join(process.cwd(), ".note-publish"));
  return {
    directory,
    config: path.join(directory, "config.json"),
    prompt: path.join(directory, "scheduled-prompt.md"),
    runs: path.join(directory, "runs"),
    ignore: path.join(directory, ".gitignore"),
  };
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function deepMerge(base, override) {
  if (Array.isArray(override)) return override;
  if (override && typeof override === "object") {
    const result = { ...(base && typeof base === "object" ? base : {}) };
    for (const [key, value] of Object.entries(override)) {
      result[key] = deepMerge(result[key], value);
    }
    return result;
  }
  return override === undefined ? base : override;
}

function defaults() {
  return {
    version: VERSION,
    profile: {
      topics: [],
      audience: "",
      goal: "",
      language: "ja",
      tone: "",
      target_chars: { min: 1500, max: 4000 },
      prohibited_topics: [],
      sources: [],
    },
    workflow: {
      outline_approval: "interactive",
      default_result: "local_draft",
      fact_check: true,
      include_toc: true,
      access_model: "ask_each_time",
      tags: [],
    },
    thumbnail: {
      mode: "ask_each_time",
      style: "",
      palette: [],
      text_policy: "short_title",
      reference_assets: [],
      require_review: true,
    },
    schedule: {
      enabled: false,
      cadence: "manual",
      days: [],
      time: "09:00",
      timezone: "Asia/Tokyo",
      articles_per_run: 1,
      runner: "manual",
      on_missed: "skip",
      deliverable: "local_draft",
    },
    safety: {
      publish_requires_fresh_confirmation: true,
      allow_scheduled_publish: false,
      store_credentials: false,
    },
  };
}

function walk(value, visitor, trail = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, visitor, [...trail, String(index)]));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      visitor(key, item, [...trail, key]);
      walk(item, visitor, [...trail, key]);
    }
  }
}

function validate(config) {
  const errors = [];
  const oneOf = (value, allowed, label) => {
    if (!allowed.includes(value)) errors.push(`${label} must be one of: ${allowed.join(", ")}`);
  };

  if (config.version !== VERSION) errors.push(`version must be ${VERSION}`);
  if (!Array.isArray(config.profile?.topics) || config.profile.topics.length === 0) {
    errors.push("profile.topics must contain at least one topic");
  }
  if (!config.profile?.audience?.trim()) errors.push("profile.audience is required");
  if (!config.profile?.goal?.trim()) errors.push("profile.goal is required");
  const min = config.profile?.target_chars?.min;
  const max = config.profile?.target_chars?.max;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 100 || max < min) {
    errors.push("profile.target_chars must contain integers with 100 <= min <= max");
  }

  oneOf(config.workflow?.outline_approval, ["interactive", "autonomous"], "workflow.outline_approval");
  oneOf(config.workflow?.default_result, ["local_draft", "note_draft"], "workflow.default_result");
  oneOf(config.workflow?.access_model, ["ask_each_time", "free", "paid", "member"], "workflow.access_model");
  oneOf(config.thumbnail?.mode, ["generate", "template", "source", "ask_each_time"], "thumbnail.mode");
  oneOf(config.thumbnail?.text_policy, ["short_title", "keyword", "none"], "thumbnail.text_policy");
  oneOf(config.schedule?.cadence, ["manual", "daily", "weekly", "custom"], "schedule.cadence");
  oneOf(config.schedule?.runner, ["manual", "auto", "codex", "claude", "cron", "launchd", "ci"], "schedule.runner");
  oneOf(config.schedule?.on_missed, ["skip", "next_run"], "schedule.on_missed");
  oneOf(config.schedule?.deliverable, ["ideas", "outline", "local_draft", "note_draft"], "schedule.deliverable");

  if (!Number.isInteger(config.schedule?.articles_per_run) ||
      config.schedule.articles_per_run < 1 ||
      config.schedule.articles_per_run > 10) {
    errors.push("schedule.articles_per_run must be an integer from 1 to 10");
  }
  if (config.schedule?.enabled && config.schedule.cadence === "manual") {
    errors.push("schedule.cadence cannot be manual when scheduling is enabled");
  }
  if (config.safety?.publish_requires_fresh_confirmation !== true) {
    errors.push("safety.publish_requires_fresh_confirmation must be true");
  }
  if (config.safety?.allow_scheduled_publish !== false) {
    errors.push("safety.allow_scheduled_publish must be false");
  }
  if (config.safety?.store_credentials !== false) {
    errors.push("safety.store_credentials must be false");
  }

  walk(config, (key, value, trail) => {
    const location = trail.join(".");
    if (SECRET_KEY.test(key) && location !== "safety.store_credentials") {
      errors.push(`credential-like key is not allowed: ${location}`);
    }
    if (typeof value === "string" && SECRET_VALUE.test(value)) {
      errors.push(`credential-like value is not allowed: ${location}`);
    }
  });

  return errors;
}

function requireConfig(files) {
  if (!fs.existsSync(files.config)) {
    throw new Error(`not_configured: ${files.config}`);
  }
  return readJson(files.config);
}

function writeLocalGuard(files) {
  fs.mkdirSync(files.directory, { recursive: true });
  fs.mkdirSync(files.runs, { recursive: true });
  fs.writeFileSync(files.ignore, "*\n!.gitignore\n", "utf8");
}

function schedulerPrompt(config) {
  return `Use $note-publish for one recurring note.com content run.

Project profile: .note-publish/config.json
Requested deliverable: ${config.schedule.deliverable}
Articles this run: ${config.schedule.articles_per_run}
Timezone: ${config.schedule.timezone}

Load and validate the saved profile. Use only configured and currently available sources.
Create the requested ideas, outline, local draft, or note.com draft and an eyecatch when required.
Write a run report under .note-publish/runs/.
Never publish, send messages, expose credentials, or change permissions.
If a required source or note capability is unavailable, create a blocked report and preserve completed local work.
`;
}

function output(value) {
  process.stdout.write(`${typeof value === "string" ? value : JSON.stringify(value, null, 2)}\n`);
}

function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  if (!COMMANDS.has(command)) {
    throw new Error("Usage: note_publish_config.mjs <status|init|validate|show|scheduled-prompt> [--dir PATH] [--answers FILE] [--force]");
  }
  const files = configPaths(options.dir);

  if (command === "status") {
    if (!fs.existsSync(files.config)) {
      output({ status: "not_configured", directory: files.directory });
      return;
    }
    const config = readJson(files.config);
    const errors = validate(config);
    output({ status: errors.length ? "invalid" : "configured", directory: files.directory, errors });
    if (errors.length) process.exitCode = 1;
    return;
  }

  if (command === "init") {
    if (!options.answers) throw new Error("--answers FILE is required");
    if (fs.existsSync(files.config) && !options.force) {
      throw new Error(`configuration already exists: ${files.config}; pass --force only after user approval`);
    }
    const answers = readJson(path.resolve(options.answers));
    const config = deepMerge(defaults(), answers);
    const errors = validate(config);
    if (errors.length) throw new Error(`invalid onboarding answers:\n- ${errors.join("\n- ")}`);
    writeLocalGuard(files);
    fs.writeFileSync(files.config, `${JSON.stringify(config, null, 2)}\n`, "utf8");
    fs.writeFileSync(files.prompt, schedulerPrompt(config), "utf8");
    output({ status: "configured", config: files.config, scheduled_prompt: files.prompt });
    return;
  }

  const config = requireConfig(files);
  const errors = validate(config);
  if (command === "validate") {
    output({ valid: errors.length === 0, errors });
    if (errors.length) process.exitCode = 1;
    return;
  }
  if (errors.length) throw new Error(`invalid configuration:\n- ${errors.join("\n- ")}`);
  if (command === "show") {
    output(config);
    return;
  }
  if (command === "scheduled-prompt") {
    writeLocalGuard(files);
    fs.writeFileSync(files.prompt, schedulerPrompt(config), "utf8");
    output({ status: "written", path: files.prompt });
  }
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
