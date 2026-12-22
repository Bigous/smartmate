import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { delimitedRows, fileFormat, indentJson, jsonRows } from "../mods/smart-mate-preview/formats.js";
import { imageSize } from "../mods/smart-mate-preview/client.mjs";

test("CSV and TSV preserve quoted cells, multiline values and escaped quotes", () => {
  assert.deepEqual(delimitedRows('Name,Note\r\nAda,"one, two"\r\nSam,"line 1\n""line 2"""\r\n', ",").rows,
    [["Name", "Note"], ["Ada", "one, two"], ["Sam", 'line 1\n"line 2"']]);
  assert.deepEqual(delimitedRows("Key\tValue\nA\t", "\t").rows, [["Key", "Value"], ["A", ""]]);
  assert.equal(delimitedRows("a\n".repeat(5002), ",").clipped, true);
  assert.equal(fileFormat("REPORT.XLSX").kind, "office");
});

test("JSON tree collapse and key search stay separate from lossless source indentation", () => {
  const model = { response: { entries: [{ target: 1 }] } };
  const collapsed = new Set(["/response"]);
  assert.deepEqual(jsonRows(model, collapsed, "").map(row => row.id), ["", "/response"]);
  assert.deepEqual(jsonRows(model, collapsed, "target").map(row => row.id), ["/response/entries/0/target"]);
  assert.equal(indentJson('{"big":90071992547409931234,"label":"a, b","big":1}'),
    '{\n  "big": 90071992547409931234,\n  "label": "a, b",\n  "big": 1\n}');
});

test("preview client confines reads and verifies remote byte transfers", () => {
  const home = mkdtempSync(join(tmpdir(), "smartmate-preview-fixture-"));
  try {
    mkdirSync(join(home, "workspace"));
    const root = join(home, "workspace");
    const invoke = (...args) => {
      const run = spawnSync(process.execPath, ["mods/smart-mate-preview/client.mjs", home, ...args], { encoding: "utf8" });
      return { status: run.status, ...JSON.parse(run.stdout) };
    };
    const inside = join(root, "table.csv"), outside = join(home, "outside.csv");
    writeFileSync(inside, "a,b\n1,2");
    writeFileSync(outside, "outside");
    assert.equal(invoke("text", root, inside, "csv").text, "a,b\n1,2");
    assert.equal(invoke("text", root, outside, "csv").status, 1);
    const png = readFileSync("preview.png");
    const sha = createHash("sha256").update(png).digest("hex");
    assert.ok(imageSize(png, "png").width > 0);
    assert.throws(() => imageSize(Buffer.from("not an image"), "webp"), /Unsupported image/);
    const submit = (bytes, expected) => {
      const { ticket } = invoke("begin");
      const encoded = bytes.toString("base64");
      const pieces = encoded.match(/.{1,200000}/g);
      pieces.forEach((part, index) => writeFileSync(join(home, "data", "smartmate", "file-previews", ticket, String(index)), part));
      return invoke("finish", ticket, String(pieces.length), expected, "png");
    };
    const cached = submit(png, sha);
    assert.equal(cached.status, 0);
    assert.deepEqual(readFileSync(join(home, cached.path)), png);
    assert.equal(submit(png, "0".repeat(64)).status, 1);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
