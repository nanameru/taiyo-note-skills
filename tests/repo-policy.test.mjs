import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const excluded = new Set([".git", "node_modules"]);
const textExtensions = new Set([".md", ".json", ".yaml", ".yml", ".mjs", ".js", ".py", ".toml", ".txt"]);
const forbidden = [
  new RegExp(["AI", "PLAY", "GUILD"].join(" "), "i"),
  new RegExp(["POR", "SEO"].join(""), "i"),
  new RegExp(["木", "村"].join("")),
  new RegExp(["b2e068", "a96fa9"].join(""), "i"),
  new RegExp(["cd8c36", "3971ea"].join(""), "i"),
  new RegExp(["nana", "taitai"].join(""), "i"),
];

function filesUnder(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (excluded.has(entry.name)) return [];
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(fullPath) : [fullPath];
  });
}

test("shared repository contains no inherited brand or fixed account identifiers", () => {
  const violations = [];
  for (const file of filesUnder(repoRoot)) {
    if (!textExtensions.has(path.extname(file))) continue;
    const relative = path.relative(repoRoot, file);
    const content = fs.readFileSync(file, "utf8");
    for (const pattern of forbidden) {
      if (pattern.test(content)) violations.push(`${relative}: ${pattern}`);
    }
  }
  assert.deepEqual(violations, []);
});

test("skill frontmatter stays minimal and required files exist", () => {
  const skill = fs.readFileSync(path.join(repoRoot, "skills/note-publish/SKILL.md"), "utf8");
  const frontmatter = skill.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const keys = frontmatter.split("\n").filter(Boolean).map((line) => line.split(":")[0]);
  assert.deepEqual(keys, ["name", "description"]);
  assert.ok(fs.existsSync(path.join(repoRoot, "skills/note-publish/agents/openai.yaml")));
  assert.ok(fs.existsSync(path.join(repoRoot, "skills/note-publish/scripts/note_publish_config.mjs")));
  assert.ok(fs.existsSync(path.join(repoRoot, "skills/note-publish/references/note-mcp-setup.md")));
});

test("bundled note MCP preserves its license and core tool contract", () => {
  const mcpRoot = path.join(repoRoot, "note-mcp");
  const server = fs.readFileSync(path.join(mcpRoot, "src/note_mcp/server.py"), "utf8");
  const license = fs.readFileSync(path.join(mcpRoot, "LICENSE"), "utf8");
  const pyproject = fs.readFileSync(path.join(mcpRoot, "pyproject.toml"), "utf8");

  for (const tool of [
    "note_check_auth",
    "note_create_draft",
    "note_update_article",
    "note_get_preview_url",
    "note_upload_eyecatch",
    "note_publish_article",
  ]) {
    assert.match(server, new RegExp(`async def ${tool}\\(`));
  }
  assert.match(pyproject, /name = "note-mcp"/);
  assert.match(pyproject, /requires-python = ">=3\.11"/);
  assert.match(license, /LicenseRef-NotearticleSkill-1\.0/);
  assert.match(license, /Built on note-article-skill/);
});
