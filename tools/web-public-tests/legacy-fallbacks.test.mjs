// Legacy Android WebView fallbacks (web/assets/css/legacy-fallbacks.css). Run: node --test tools/web-public-tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const exists = (p) => existsSync(new URL("../../" + p, import.meta.url));
const CSS = read("web/assets/css/legacy-fallbacks.css");
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const code = stripComments(CSS);

// The same CSS patterns as tools/qa/legacy-webview-guard.mjs (features newer than Chrome 60). If the guard changes, update this list.
const GUARDED = [
  [":has()", /:has\(/g], [":is()/:where()", /:(is|where)\(/g], ["inset", /[;{\s]inset\s*:/g], ["aspect-ratio", /aspect-ratio\s*:/g],
  ["dvh/svh/lvh", /\d(dvh|svh|lvh|dvw|svw|lvw)\b/g], ["clamp()", /\bclamp\(/g], ["min()/max()", /(^|[^-\w])(min|max)\(/gm], ["color-mix()", /color-mix\(/g],
  ["@layer", /@layer\b/g], ["@container", /@container\b/g], [":focus-visible", /:focus-visible/g], ["accent-color", /accent-color\s*:/g],
  ["text-wrap", /text-wrap\s*:/g], ["individual transform props", /[;{\s](translate|scale|rotate)\s*:/g], ["oklch()/oklab()", /\bok(lch|lab)\(/g],
  ["light-dark()", /light-dark\(/g], ["@property", /@property\b/g], ["scrollbar-gutter", /scrollbar-gutter\s*:/g], ["content-visibility", /content-visibility\s*:/g],
  ["field-sizing", /field-sizing\s*:/g], ["CSS nesting", /\{[^{}]*\n\s*&[\s.:#\[>+~]/g],
];

test("uses none of the features the legacy-WebView guard counts, so the baseline cannot grow", () => {
  for (const [name, re] of GUARDED) assert.equal((code.match(re) || []).length, 0, name);
});

test("stays small: under 1 KB gzipped (eager budget)", () => {
  assert.ok(gzipSync(CSS, { level: 9 }).length < 1000, "gzipped size " + gzipSync(CSS, { level: 9 }).length);
});

test("index.html loads it before site.css and auth-showcase.css, so the modern rules win where they are supported", () => {
  const html = read("web/index.html");
  const at = (f) => html.indexOf('/assets/css/' + f);
  assert.ok(at("legacy-fallbacks.css") > 0, "linked");
  assert.ok(at("legacy-fallbacks.css") < at("site.css"));
  assert.ok(at("legacy-fallbacks.css") < at("auth-showcase.css"));
  assert.equal((html.match(/legacy-fallbacks\.css/g) || []).length, 1);
});

test("every fallback selector still exists in site.css or auth-showcase.css (so a fallback cannot rot unnoticed)", { skip: !(exists("web/assets/css/site.css") && exists("web/assets/css/auth-showcase.css")) }, () => {
  const later = stripComments(read("web/assets/css/site.css") + "\n" + read("web/assets/css/auth-showcase.css"));
  const selectors = [...code.matchAll(/([^{}@;]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(",")).map((x) => x.trim()).filter(Boolean);
  assert.ok(selectors.length >= 20, "found " + selectors.length + " selectors");
  for (const s of selectors) assert.ok(later.includes(s), "selector not found in site.css/auth-showcase.css: " + s);
});

test("shorthand fallbacks keep a font family, and fills never fall back to black", () => {
  for (const m of code.matchAll(/(^|[;{\s])font:([^;}]+)/g)) assert.match(m[2], /var\(--font-(display|body)\)/, "font shorthand without a family: " + m[2]);
  for (const m of code.matchAll(/\.ae-art \.k\d+s?\{([^}]*)\}/g)) assert.match(m[1], /var\(--pc\)/);
});
