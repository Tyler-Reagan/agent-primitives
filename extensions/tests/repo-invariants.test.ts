import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function findFilesNamed(dir: string, target: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...findFilesNamed(full, target));
    } else if (entry.name === target) {
      found.push(path.relative(ROOT, full));
    }
  }
  return found;
}

function readManifest(): { pi?: Record<string, string[]> } {
  return JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
}

test("package.json is the only manifest and covers existing resource dirs", () => {
  const manifests = findFilesNamed(ROOT, "package.json");
  assert.deepEqual(manifests, ["package.json"], `Unexpected manifests: ${manifests.join(", ")}. Keep package.json as the only manifest at repo root.`);

  const piPaths = Object.values(readManifest().pi ?? {}).flat();
  for (const dir of ["commands", "extensions", "skills", "themes"]) {
    if (!fs.existsSync(path.join(ROOT, dir))) continue;
    const covered = piPaths.some((p) => p === `./${dir}` || p.startsWith(`./${dir}/`));
    assert.ok(covered, `Top-level resource dir "${dir}/" is missing from package.json "pi" paths.`);
  }
});

test("every file matching pi.extensions exports a default function", () => {
  const patterns = readManifest().pi?.extensions ?? [];
  assert.ok(patterns.length > 0, 'package.json "pi.extensions" must list extension paths.');

  for (const pattern of patterns) {
    const clean = pattern.replace(/^\.\//, "");
    const files = clean.endsWith("/*.ts")
      ? fs
          .readdirSync(path.join(ROOT, path.dirname(clean)), { withFileTypes: true })
          .filter((e) => e.isFile() && e.name.endsWith(".ts"))
          .map((e) => path.join(path.dirname(clean), e.name))
      : [clean];

    for (const rel of files) {
      const source = fs.readFileSync(path.join(ROOT, rel), "utf8");
      assert.match(
        source,
        /\bexport\s+default\s+(?:async\s+)?function\b/,
        `${rel} matches pi.extensions ("${pattern}") but does not export a default factory function. Move helper modules under extensions/lib/.`,
      );
    }
  }
});

test("every skill folder has SKILL.md and is linked in README.md", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const skillsDir = path.join(ROOT, "skills");
  const skillDirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  assert.ok(skillDirs.length > 0, "skills/ should contain at least one skill.");
  for (const name of skillDirs) {
    const skillMd = path.join(skillsDir, name, "SKILL.md");
    assert.ok(fs.existsSync(skillMd), `skills/${name}/ is missing SKILL.md.`);
    assert.ok(
      readme.includes(`skills/${name}/SKILL.md`),
      `skills/${name}/ is not linked in README.md (expected "skills/${name}/SKILL.md").`,
    );
  }
});
