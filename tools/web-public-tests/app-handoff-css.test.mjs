// WEB-M10: app-handoff.css must not use CSS newer than Chrome 60 (tools/qa/legacy-webview-guard.mjs fails CI on new uses).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../web/assets/css/app-handoff.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
// Same patterns as the guard (features newer than Chrome 60). If the guard changes, update this list.
const GUARDED = [
  [":has()", /:has\(/g], [":is()/:where()", /:(is|where)\(/g], ["inset", /[;{\s]inset\s*:/g], ["aspect-ratio", /aspect-ratio\s*:/g],
  ["dvh/svh/lvh", /\d(dvh|svh|lvh|dvw|svw|lvw)\b/g], ["clamp()", /\bclamp\(/g], ["min()/max()", /(^|[^-\w])(min|max)\(/gm], ["color-mix()", /color-mix\(/g],
  ["@layer", /@layer\b/g], ["@container", /@container\b/g], [":focus-visible", /:focus-visible/g], ["accent-color", /accent-color\s*:/g],
  ["text-wrap", /text-wrap\s*:/g], ["individual transform props", /[;{\s](translate|scale|rotate)\s*:/g], ["oklch()/oklab()", /\bok(lch|lab)\(/g],
  ["light-dark()", /light-dark\(/g], ["@property", /@property\b/g], ["scrollbar-gutter", /scrollbar-gutter\s*:/g], ["content-visibility", /content-visibility\s*:/g],
  ["field-sizing", /field-sizing\s*:/g], ["CSS nesting", /\{[^{}]*\n\s*&[\s.:#\[>+~]/g],
];

test("app-handoff.css uses no CSS feature the legacy-WebView guard counts", () => {
  for (const [name, re] of GUARDED) assert.equal((css.match(re) || []).length, 0, name);
});

test("the scene colours still come from design tokens, and motion stays opt-in", () => {
  assert.match(css, /var\(--brand\)/);
  assert.match(css, /@media\(prefers-reduced-motion:no-preference\)\{[\s\S]*animation:ah-drive/);
  assert.doesNotMatch(css.replace(/@media\(prefers-reduced-motion:no-preference\)\{[\s\S]*?\n\}/, ""), /animation:/);
});
