import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";
import History from "./history.mjs";

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), "pw-history-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const reporter = new History();
  reporter.root = root;
  reporter.onBegin();
  return reporter;
}

function finish(reporter, status = "passed") {
  reporter.onEnd({ status });
  return JSON.parse(
    readFileSync(join(reporter.folder, "summary.json"), "utf8"),
  );
}

function attempt(reporter, values = {}, title = ["desktop", "planner"]) {
  reporter.onTestEnd(
    { titlePath: () => title },
    {
      status: "passed",
      retry: 0,
      duration: 42,
      errors: [],
      attachments: [],
      ...values,
    },
  );
}

// Seed older runs directly so ordering never depends on sleeps or clock resolution.
function seed(root, day, completed = true) {
  const name = `2000-01-${String(day).padStart(2, "0")}T00-00-00.000Z-00000000-0000-4000-8000-000000000000`;
  const dir = join(root, name);
  mkdirSync(dir);
  if (completed)
    writeFileSync(
      join(dir, "summary.json"),
      JSON.stringify({ status: day % 2 ? "passed" : "failed" }),
    );
  return name;
}

for (const count of [0, 1, 2, 3, 7]) {
  test(`retains up to three completed runs with ${count} prior runs`, (t) => {
    const r = setup(t);
    const names = Array.from({ length: count }, (_, i) =>
      seed(r.root, count - i),
    );
    finish(r, "failed");
    assert.deepEqual(
      readdirSync(r.root).sort(),
      [...names.slice(0, 2), basename(r.folder)].sort(),
    );
  });
}

test("cleanup preserves unfinished runs, unrelated folders and files", (t) => {
  const r = setup(t);
  const pending = seed(r.root, 1, false);
  mkdirSync(join(r.root, "notes"));
  writeFileSync(join(r.root, "notes", "summary.json"), "unrelated");
  writeFileSync(join(r.root, "notes.txt"), "keep");
  seed(r.root, 2);
  const keep = [seed(r.root, 3), seed(r.root, 4)];
  finish(r);
  assert.deepEqual(
    readdirSync(r.root).sort(),
    [pending, ...keep, "notes", "notes.txt", basename(r.folder)].sort(),
  );
  assert.equal(
    readFileSync(join(r.root, "notes", "summary.json"), "utf8"),
    "unrelated",
  );
});

test("cleanup ignores directory links even when their names look like completed runs", (t) => {
  const r = setup(t);
  const name = seed(r.root, 1, false);
  rmSync(join(r.root, name), { recursive: true });
  mkdirSync(join(r.root, "target"));
  writeFileSync(join(r.root, "target", "summary.json"), "{}");
  symlinkSync(join(r.root, "target"), join(r.root, name), "junction");
  seed(r.root, 2);
  seed(r.root, 3);
  finish(r);
  assert.equal(readFileSync(join(r.root, name, "summary.json"), "utf8"), "{}");
});

test("preserves run-level errors even if no test started", (t) => {
  const r = setup(t);
  r.onError({ message: "startup failed", value: "fallback" });
  r.onError({ value: "server unavailable" });
  assert.deepEqual(finish(r, "failed"), {
    status: "failed",
    errors: ["startup failed", "server unavailable"],
    tests: [],
  });
});

test("records failures and successful retries separately across projects", (t) => {
  const r = setup(t);
  attempt(r, {
    status: "failed",
    errors: [{ message: "timeout" }, { value: "missing" }],
  });
  attempt(r, { retry: 1, duration: 21 });
  attempt(r, { status: "skipped", duration: 0 }, ["mobile", "planner"]);
  const { tests, errors } = finish(r);
  assert.deepEqual(errors, []);
  assert.deepEqual(tests, [
    {
      title: ["desktop", "planner"],
      status: "failed",
      retry: 0,
      durationMs: 42,
      errors: ["timeout", "missing"],
      files: [],
    },
    {
      title: ["desktop", "planner"],
      status: "passed",
      retry: 1,
      durationMs: 21,
      errors: [],
      files: [],
    },
    {
      title: ["mobile", "planner"],
      status: "skipped",
      retry: 0,
      durationMs: 0,
      errors: [],
      files: [],
    },
  ]);
});

test("archives diagnostics, traces and repeated screenshots without overwriting retry evidence", (t) => {
  const r = setup(t);
  const trace = join(r.root, "trace.zip");
  const zip = Buffer.from([80, 75, 0, 255]);
  const png = Buffer.from([137, 80, 78, 71, 0, 254]);
  const second = Buffer.from([137, 80, 78, 71, 255, 0]);
  writeFileSync(trace, zip);
  const json = Buffer.from('{"events":[]}');
  attempt(r, {
    status: "failed",
    attachments: [
      { name: "diagnostics", body: json },
      { name: "trace", path: trace },
      { name: "screenshot", body: png },
      { name: "screenshot", body: second },
    ],
  });
  rmSync(trace);
  attempt(r, { retry: 1, attachments: [{ name: "screenshot", body: second }] });
  const { tests } = finish(r);
  const files = tests.flatMap((entry) => entry.files);
  assert.equal(new Set(files).size, 5);
  assert.deepEqual(
    files.map((f) => f.split(".").pop()),
    ["json", "zip", "png", "png", "png"],
  );
  assert.deepEqual(
    files.map((f) => readFileSync(join(r.folder, f))),
    [json, zip, png, second, second],
  );
});

test("unsupported and empty attachments leave no dangling file references", (t) => {
  const r = setup(t);
  attempt(r, {
    attachments: [
      { name: "video", body: Buffer.from("ignored") },
      { name: "trace" },
      { name: "diagnostics", body: Buffer.from("{}") },
    ],
  });
  const { tests } = finish(r);
  assert.equal(tests[0].files.length, 1);
  assert.equal(readFileSync(join(r.folder, tests[0].files[0]), "utf8"), "{}");
  assert.equal(readdirSync(join(r.folder, "001")).length, 1);
});

test("restarting the reporter clears previous errors and tests", (t) => {
  const r = setup(t);
  r.onError({ message: "old error" });
  attempt(r);
  const first = r.folder;
  finish(r, "failed");
  r.onBegin();
  assert.notEqual(r.folder, first);
  assert.deepEqual(finish(r), { status: "passed", errors: [], tests: [] });
});
