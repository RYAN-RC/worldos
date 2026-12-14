// The constitution and the code must say the same thing.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARTICLES, GUARANTEES } from "../src/articles.ts";

const root = new URL("../../", import.meta.url);
const constitution = readFileSync(new URL("CONSTITUTION.md", root), "utf8").replace(/\r\n/g, "\n");
const guaranteesDoc = readFileSync(new URL("docs/guarantees.md", root), "utf8").replace(/\r\n/g, "\n");

test("there are nineteen articles, numbered in order", () => {
  assert.equal(ARTICLES.length, 19);
  ARTICLES.forEach((a, i) => assert.equal(a.n, i + 1));
});

test("CONSTITUTION.md carries every article word for word", () => {
  for (const a of ARTICLES) {
    const line = `${a.n}. **${a.bold}** ${a.rest}`;
    assert.ok(constitution.includes(line), `CONSTITUTION.md is missing or has changed article ${a.n}:\n${line}`);
  }
});

test("every guarantee serves an article that exists", () => {
  assert.equal(GUARANTEES.length, 15);
  for (const g of GUARANTEES) {
    assert.ok(ARTICLES.some((a) => a.n === g.article), `guarantee ${g.n} cites article ${g.article}, which does not exist`);
  }
});

test("docs/guarantees.md matches the code", () => {
  for (const g of GUARANTEES) {
    const row = new RegExp(`^\\| ${g.n} \\| \\*\\*${g.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\*\\*.*\\| ${g.article} \\|$`, "m");
    assert.match(guaranteesDoc, row, `docs/guarantees.md row for guarantee ${g.n} does not match the code`);
  }
});
