import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { chromium } from "playwright";
import { z } from "zod";
import { Monitor, emptyReport } from "./diagnostics.mjs";

export async function launch() {
  const browser = await chromium.launch(
    process.env.USE_CHROME === "1" ? { channel: "chrome" } : {},
  );
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(15000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    return { browser, page, monitor: new Monitor(page, cdp) };
  } catch (e) {
    await browser.close();
    throw e;
  }
}

export function createServer(open = launch) {
  const server = new McpServer({ name: "browser-actions", version: "0.1.0" });
  let state;
  let queue = Promise.resolve();
  function register(name, description, inputSchema, act) {
    server.registerTool(name, { description, inputSchema }, (args) => {
      const result = queue.then(async () => {
        let report;
        try {
          if (state?.page.isClosed()) {
            await state.browser.close();
            state = undefined;
          }
          state ??= await open();
          report = await state.monitor.run(name, () => act(state.page, args));
        } catch (e) {
          report = emptyReport(name);
          report.error = String(e).split("\n")[0].slice(0, 300);
          report.unavailable = [
            "browser",
            "ui",
            "console",
            "network",
            "performance",
          ];
        }
        return {
          isError: !report.ok,
          structuredContent: report,
          content: [{ type: "text", text: JSON.stringify(report) }],
        };
      });
      queue = result.then(
        () => {},
        () => {},
      );
      return result;
    });
  }
  const selector = z
    .string()
    .min(1)
    .describe("Playwright selector, e.g. #minutes or text=Save");
  register(
    "navigate",
    "Open a local development URL in the session tab.",
    { url: z.string() },
    (p, { url }) => {
      const u = new URL(url);
      if (
        !["http:", "https:"].includes(u.protocol) ||
        !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname) ||
        u.username ||
        u.password
      )
        throw Error("Expected a local HTTP URL");
      return p.goto(u.href, { waitUntil: "domcontentloaded" });
    },
  );
  register("click", "Click a single matching element.", { selector }, (p, a) =>
    p.locator(a.selector).click(),
  );
  register(
    "fill",
    "Replace the value of a form control.",
    { selector, value: z.string() },
    (p, a) => p.locator(a.selector).fill(a.value),
  );
  register(
    "press",
    "Press a key on the focused element.",
    { key: z.string() },
    (p, a) => p.keyboard.press(a.key),
  );
  register(
    "scroll",
    "Scroll the page by a vertical pixel offset.",
    { pixels: z.number().int() },
    (p, a) => p.mouse.wheel(0, a.pixels),
  );
  register(
    "resize",
    "Set viewport dimensions in CSS pixels.",
    {
      width: z.number().int().min(1).max(4096),
      height: z.number().int().min(1).max(4096),
    },
    (p, a) => p.setViewportSize(a),
  );
  register(
    "observe",
    "Collect delayed events and current UI. Optionally wait for a selector.",
    { selector: selector.optional() },
    (p, a) =>
      a.selector
        ? p.locator(a.selector).waitFor({ state: "visible" })
        : undefined,
  );
  return {
    server,
    close: async () => {
      await queue;
      await state?.browser.close();
    },
  };
}
