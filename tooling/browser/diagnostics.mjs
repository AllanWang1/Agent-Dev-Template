import { setTimeout as delay } from "node:timers/promises";

function bucket() {
  return { total: 0, issues: 0, events: [] };
}
function add(group, event, issue) {
  group.total++;
  if (issue) group.issues++;
  group.events.push(event);
  if (group.events.length > 15) group.events.shift();
}
function location(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:"
      ? u.origin + u.pathname
      : u.protocol;
  } catch {
    return null;
  }
}
function message(text) {
  return text
    .replace(/https?:\/\/[^\s]+/g, (url) => location(url) ?? "[url]")
    .replace(
      /(bearer\s+|(?:token|password|secret|authorization)\s*[:=]\s*)\S+/gi,
      "$1[redacted]",
    )
    .slice(0, 300);
}

export function emptyReport(action) {
  return {
    action,
    ok: false,
    error: null,
    elapsedMs: 0,
    actionMs: null,
    carriedOver: { console: 0, network: 0, started: 0 },
    url: null,
    ui: null,
    console: bucket(),
    network: { ...bucket(), started: 0, pending: 0 },
    performance: { before: null, after: null },
    unavailable: [],
  };
}

export class Monitor {
  pending = new Set();
  current = emptyReport("idle");
  constructor(page, cdp) {
    this.page = page;
    this.cdp = cdp;
    const entry = (level, text) =>
      add(
        this.current.console,
        { level, text: message(text) },
        ["error", "warning", "exception"].includes(level),
      );
    page.on("console", (m) => entry(m.type(), m.text()));
    page.on("pageerror", (e) => entry("exception", e.message));
    page.on("crash", () => entry("exception", "Page crashed"));
    page.on("request", (r) => {
      this.pending.add(r);
      this.current.network.started++;
    });
    page.on("requestfinished", (r) => this.pending.delete(r));
    page.on("response", (r) =>
      add(
        this.current.network,
        {
          method: r.request().method(),
          url: location(r.url()),
          status: r.status(),
        },
        r.status() >= 400,
      ),
    );
    page.on("requestfailed", (r) => {
      this.pending.delete(r);
      add(
        this.current.network,
        {
          method: r.method(),
          url: location(r.url()),
          failure: message(r.failure()?.errorText ?? "unknown"),
        },
        true,
      );
    });
  }
  async sample(report, phase) {
    try {
      const { metrics } = await this.cdp.send("Performance.getMetrics");
      const keep = [
        "Nodes",
        "JSHeapUsedSize",
        "LayoutCount",
        "ScriptDuration",
        "TaskDuration",
      ];
      report.performance[phase] = Object.fromEntries(
        metrics
          .filter((m) => keep.includes(m.name))
          .map((m) => [m.name, m.value]),
      );
    } catch {
      report.unavailable.push("performance." + phase);
    }
  }
  async run(action, perform) {
    // WHY: Events that arrived after the previous report remain visible on the next call.
    const report = this.current;
    report.action = action;
    report.carriedOver = {
      console: report.console.total,
      network: report.network.total,
      started: report.network.started,
    };
    const start = performance.now();
    await this.sample(report, "before");
    const actionStart = performance.now();
    try {
      await perform();
      report.ok = true;
    } catch (e) {
      report.error = message(String(e).split("\n")[0]);
    }
    report.actionMs = Math.round(performance.now() - actionStart);
    await delay(200);
    try {
      report.ui = (
        await this.page.locator("body").ariaSnapshot({ timeout: 1500 })
      ).slice(0, 3000);
    } catch {
      report.unavailable.push("ui");
    }
    await this.sample(report, "after");
    report.url = location(this.page.url());
    report.network.pending = this.pending.size;
    report.elapsedMs = Math.round(performance.now() - start);
    this.current = emptyReport("idle");
    return report;
  }
}
