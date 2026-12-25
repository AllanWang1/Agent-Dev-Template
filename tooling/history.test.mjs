import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import History from "./history.mjs";

test("retains three completed runs with retries and preserves unrelated folders", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "pw-history-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "notes"));
  const runs = [];
  for (const status of ["passed", "failed", "passed", "failed"]) {
    const reporter = new History();
    reporter.root = root;
    reporter.onBegin();
    runs.push(basename(reporter.folder));
    const trace = join(root, "trace.zip");
    writeFileSync(trace, "sample");
    for (const retry of [0, 1]) {
      reporter.onTestEnd(
        { titlePath: () => ["desktop", "example"] },
        {
          status,
          retry,
          errors: [],
          attachments: [
            { name: "diagnostics", body: Buffer.from("{}") },
            { name: "trace", path: trace },
          ],
        },
      );
    }
    reporter.onEnd({ status });
    rmSync(trace);
    const summary = JSON.parse(
      readFileSync(join(reporter.folder, "summary.json"), "utf8"),
    );
    assert.equal(summary.status, status);
    assert.deepEqual(
      summary.tests.map((t) => t.retry),
      [0, 1],
    );
    for (const entry of summary.tests)
      assert.deepEqual(
        entry.files.map((f) => readFileSync(join(reporter.folder, f), "utf8")),
        ["{}", "sample"],
      );
    await delay(5);
  }
  assert.deepEqual(
    readdirSync(root).sort(),
    [...runs.slice(1), "notes"].sort(),
  );
});
