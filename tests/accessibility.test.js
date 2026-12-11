// Static accessibility and mobile contract tests. No network, no browser,
// no rendered page claim. They pin the shell, style, and app strings that
// keyboard, screen reader, and small screen visitors depend on, so a later
// edit cannot silently drop them. They do not prove a full WCAG audit.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const html = read("index.html");
const app = read("src/app.js");
const css = read("src/styles.css");

test("skip link targets a focusable main landmark", () => {
  assert.match(html, /class="skip" href="#main"/);
  assert.match(html, /<main id="main" tabindex="-1">/);
  assert.match(css, /\.skip:focus/);
});

test("every filter control has a visible label", () => {
  for (const id of ["search", "tierFilter", "sortBy", "signalFilter"]) {
    assert.match(html, new RegExp('<label class="ctl"><span>[^<]+</span><(input|select) id="' + id + '"'), id);
  }
});

test("pool table has caption, column scope, and a focusable scroll region", () => {
  assert.match(html, /<caption class="sr">First 20/);
  assert.equal((html.match(/scope="col"/g) || []).length, 9);
  assert.match(html, /class="tablewrap" tabindex="0" role="region" aria-label="[^"]*scrollable"/);
});

test("score bar is a meter with value text, drill button names its category", () => {
  assert.match(app, /role="meter"[^>]*aria-valuemin="0" aria-valuemax="100" aria-valuenow=/);
  assert.match(app, /aria-valuetext="\$\{item\.score\} of 100"/);
  assert.match(app, /aria-label="Load top coins for /);
});

test("empty filter and unavailable source are different announced states", () => {
  assert.match(app, /No narrative matches this filter\. Clear the filter/);
  assert.match(app, /Category source unavailable\. No substitute ranking is shown/);
  assert.match(app, /Pool source unavailable\. No substitute numbers are shown/);
  assert.match(html, /id="categories" class="rows" aria-live="polite"/);
  assert.match(html, /id="drilldown" class="facts" aria-live="polite"/);
});

test("keyboard focus is visible and touch targets reach 44px", () => {
  assert.match(css, /:focus-visible\{outline:3px solid/);
  assert.match(css, /button,input,select,summary\{min-height:44px\}/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("mobile contract collapses controls and keeps the key field inside the viewport", () => {
  assert.match(css, /@media\(max-width:560px\)/);
  assert.match(css, /\.controls\{grid-template-columns:1fr\}/);
  assert.match(css, /\.keybar input\{min-width:min\(260px,100%\)\}/);
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1"/);
});

function luminance(hex) {
  const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("text colours on the card background meet 4.5 to 1 contrast", () => {
  const vars = Object.fromEntries([...css.matchAll(/--(\w+):(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
  for (const name of ["text", "muted", "blue", "green", "red", "amber"]) {
    assert.ok(contrast(vars[name], vars.card) >= 4.5, name + " contrast " + contrast(vars[name], vars.card).toFixed(2));
  }
  assert.ok(contrast("#5a6b8a", "#f6f9ff") >= 4.5, "key panel small text");
  assert.ok(contrast("#03111f", vars.blue) >= 4.5, "primary button text");
});

test("all shell buttons declare type button so they never submit a form", () => {
  const buttons = html.match(/<button[^>]*>/g) || [];
  assert.ok(buttons.length >= 6);
  for (const button of buttons) assert.match(button, /type="button"/, button);
});
