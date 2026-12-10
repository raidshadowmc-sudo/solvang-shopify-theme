#!/usr/bin/env node
/**
 * Static validator for Solvang Shopify Online Store 2.0 theme:
 *  - Validates all JSON config, locale, group, and template files
 *  - Extracts and parses every {% schema %}...{% endschema %} block in sections/*.liquid
 *  - Verifies balanced Liquid control flow tags across layout/sections/snippets
 *  - Verifies bundled asset references resolve to existing files in assets/
 */

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

const collectFiles = (dir, ext) => {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  const results = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const abs = path.join(full, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(path.join(dir, entry.name), ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(abs);
    }
  }
  return results;
};

let errors = 0;

// 1. Validate JSON files
for (const dir of ["config", "locales", "sections", "templates"]) {
  for (const file of collectFiles(dir, ".json")) {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      console.error(`INVALID JSON: ${path.relative(root, file)} -> ${err.message}`);
      errors++;
    }
  }
}

// 2. Validate Liquid schemas & balanced block tags
const liquidFiles = [
  ...collectFiles("layout", ".liquid"),
  ...collectFiles("sections", ".liquid"),
  ...collectFiles("snippets", ".liquid"),
];

const pairedTags = [
  ["if", "endif"],
  ["unless", "endunless"],
  ["for", "endfor"],
  ["case", "endcase"],
  ["form", "endform"],
  ["paginate", "endpaginate"],
  ["schema", "endschema"],
  ["style", "endstyle"],
];

let schemaCount = 0;

for (const file of liquidFiles) {
  const rel = path.relative(root, file);
  const src = fs.readFileSync(file, "utf8");

  // Schema JSON validation for section files
  if (rel.startsWith(`sections${path.sep}`)) {
    const match = src.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
    if (!match) {
      console.error(`MISSING SCHEMA: ${rel}`);
      errors++;
    } else {
      try {
        const schema = JSON.parse(match[1]);
        if (!schema.name) {
          console.error(`SCHEMA MISSING "name": ${rel}`);
          errors++;
        }
        schemaCount++;
      } catch (err) {
        console.error(`INVALID SCHEMA JSON in ${rel}: ${err.message}`);
        errors++;
      }
    }
  }

  // Balanced block tag check
  for (const [openTag, closeTag] of pairedTags) {
    const openRe = new RegExp(`\\{%-?\\s*${openTag}\\b`, "g");
    const closeRe = new RegExp(`\\{%-?\\s*${closeTag}\\b`, "g");
    const opens = (src.match(openRe) || []).length;
    const closes = (src.match(closeRe) || []).length;
    if (opens !== closes) {
      console.error(
        `UNBALANCED TAG in ${rel}: {% ${openTag} %} (${opens}) != {% ${closeTag} %} (${closes})`
      );
      errors++;
    }
  }

  // Verify quoted asset_url filenames exist
  for (const m of src.matchAll(/'([a-zA-Z0-9._-]+)'\s*\|\s*asset_url/g)) {
    const assetPath = path.join(root, "assets", m[1]);
    if (!fs.existsSync(assetPath)) {
      console.error(`MISSING ASSET referenced in ${rel}: assets/${m[1]}`);
      errors++;
    }
  }
}

// 3. Verify template section references exist in sections/
for (const file of collectFiles("templates", ".json")) {
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const [key, cfg] of Object.entries(data.sections || {})) {
    const secFile = path.join(root, "sections", `${cfg.type}.liquid`);
    if (!fs.existsSync(secFile)) {
      console.error(
        `MISSING SECTION "${cfg.type}" (block "${key}") in ${path.relative(root, file)}`
      );
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\nTheme validation FAILED with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `Theme validation PASSED (${liquidFiles.length} Liquid files, ${schemaCount} schemas verified).`
);
