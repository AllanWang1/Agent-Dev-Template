import { test as base, type CDPSession } from "@playwright/test";
export { expect } from "@playwright/test";

function cleanUrl(raw: string) {
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol)
      ? url.origin + url.pathname
      : url.protocol;
  } catch {
    return "<unknown>";
  }
}

export const test = base.extend<{ diagnostics: undefined }>({
  diagnostics: [
    async ({ page, browserName }, runTest, info) => {
      const events: unknown[] = [];
      function record(kind: string, details: object) {
        events.push({ at: new Date().toISOString(), kind, ...details });
      }
      page.on("console", (msg) => {
        record("console", {
          level: msg.type(),
          text: msg.text(),
          source: cleanUrl(msg.location().url),
          line: msg.location().lineNumber,
        });
      });
      page.on("pageerror", (err) => {
        record("exception", { message: err.message, stack: err.stack });
      });
      page.on("request", (r) => {
        record("request", {
          method: r.method(),
          url: cleanUrl(r.url()),
          resource: r.resourceType(),
        });
      });
      page.on("response", (r) => {
        record("response", { url: cleanUrl(r.url()), status: r.status() });
      });
      page.on("requestfinished", (r) => {
        record("finished", { url: cleanUrl(r.url()), timing: r.timing() });
      });
      page.on("requestfailed", (r) => {
        record("failed", {
          url: cleanUrl(r.url()),
          reason: r.failure()?.errorText,
        });
      });
      page.on("crash", () => {
        record("crash", {});
      });
      let session: CDPSession | undefined;
      async function sample(phase: string) {
        if (session) {
          const { metrics } = await session.send("Performance.getMetrics");
          record("performance", {
            phase,
            metrics: Object.fromEntries(metrics.map((m) => [m.name, m.value])),
          });
        }
      }
      try {
        if (browserName === "chromium") {
          session = await page.context().newCDPSession(page);
          session.on("Log.entryAdded", ({ entry }) => {
            record("cdp-log", {
              level: entry.level,
              source: entry.source,
              text: entry.text,
              url: cleanUrl(entry.url ?? ""),
            });
          });
          await session.send("Log.enable");
          await session.send("Performance.enable");
          await sample("before");
        }
        await runTest(undefined);
      } finally {
        try {
          await sample("after");
        } catch (error) {
          record("sample-unavailable", { message: String(error) });
        }
        await session?.detach().catch(() => undefined);
        await info.attach("diagnostics", {
          body: JSON.stringify({ browserName, events }, null, 2),
          contentType: "application/json",
        });
      }
    },
    { auto: true },
  ],
});
