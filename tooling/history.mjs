import { randomUUID } from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export default class History {
  results = [];
  errors = [];
  root = fileURLToPath(new URL("../playwright-history/", import.meta.url));
  onBegin() {
    this.results = [];
    this.errors = [];
    this.folder = join(
      this.root,
      new Date().toISOString().replaceAll(":", "-") + "-" + randomUUID(),
    );
    mkdirSync(this.folder, { recursive: true });
  }
  onError(error) {
    this.errors.push(error.message ?? error.value);
  }
  onTestEnd(test, result) {
    const id = String(this.results.length + 1).padStart(3, "0");
    const dir = join(this.folder, id);
    mkdirSync(dir);
    const files = [];
    for (const a of result.attachments) {
      const ext = { diagnostics: "json", trace: "zip", screenshot: "png" }[
        a.name
      ];
      if (!["diagnostics", "trace", "screenshot"].includes(a.name)) continue;
      const name = a.name + "-" + files.length + "." + ext;
      if (a.path) copyFileSync(a.path, join(dir, name));
      else if (a.body) writeFileSync(join(dir, name), a.body);
      else continue;
      files.push(id + "/" + name);
    }
    this.results.push({
      title: test.titlePath(),
      retry: result.retry,
      status: result.status,
      durationMs: result.duration,
      errors: result.errors.map((e) => e.message ?? e.value),
      files,
    });
  }
  onEnd(result) {
    if (!this.folder) return;
    writeFileSync(
      join(this.folder, "summary.json"),
      JSON.stringify(
        { status: result.status, errors: this.errors, tests: this.results },
        null,
        2,
      ),
    );
    const completed = readdirSync(this.root, { withFileTypes: true })
      .filter(
        (d) =>
          d.isDirectory() &&
          /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z-[a-f0-9-]{36}$/.test(
            d.name,
          ) &&
          existsSync(join(this.root, d.name, "summary.json")),
      )
      .map((d) => d.name)
      .sort();
    for (const old of completed.slice(0, -3))
      rmSync(join(this.root, old), { recursive: true, force: true });
    console.log("Playwright history:", this.folder);
  }
}
