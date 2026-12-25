import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Monitor } from "./diagnostics.mjs";
import { createServer } from "./server.mjs";

async function connect(t, open) {
  const { server, close } = createServer(open);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await server.connect(a);
  await client.connect(b);
  t.after(async () => {
    await client.close();
    await server.close();
    await close();
  });
  return client;
}
function fake() {
  const page = Object.assign(new EventEmitter(), {
    isClosed: () => false,
    url: () => "http://localhost:3000/?secret=abc",
    locator: () => ({
      ariaSnapshot: async () => "- heading: Example",
      click: async () => {
        page.emit("console", {
          type: () => "warning",
          text: () => "Bearer hidden",
        });
        page.emit("pageerror", new Error("failed"));
        const r = {
          url: () => page.url(),
          method: () => "GET",
          status: () => 503,
          request: () => r,
        };
        page.emit("request", r);
        page.emit("response", r);
        page.emit("requestfinished", r);
      },
      fill: async () => {
        throw Error("not editable");
      },
    }),
    keyboard: { press: async () => {} },
    mouse: { wheel: async () => {} },
    setViewportSize: async () => {},
    goto: async () => {},
  });
  const cdp = {
    send: async () => ({ metrics: [{ name: "Nodes", value: 12 }] }),
  };
  return {
    page,
    monitor: new Monitor(page, cdp),
    browser: { close: async () => {} },
  };
}
test("each advertised action returns the same observations without a second call", async (t) => {
  const state = fake();
  const c = await connect(t, async () => state);
  const inputs = {
    navigate: { url: "http://localhost:3000" },
    click: { selector: "button" },
    fill: { selector: "input", value: "abc" },
    scroll: { pixels: 10 },
    resize: { width: 390, height: 840 },
    press: { key: "Enter" },
    observe: {},
  };
  const { tools } = await c.listTools();
  assert.deepEqual(tools.map((x) => x.name).sort(), Object.keys(inputs).sort());
  for (const [name, args] of Object.entries(inputs)) {
    const result = await c.callTool({ name, arguments: args });
    const r = result.structuredContent;
    assert.equal(r.action, name);
    assert.equal(r.url, "http://localhost:3000/");
    assert.equal(r.ui, "- heading: Example");
    assert.equal(r.performance.before.Nodes, 12);
    assert.equal(r.performance.after.Nodes, 12);
    assert.equal(r.network.pending, 0);
    assert.equal(r.network.issues, name === "click" ? 1 : 0);
    assert.equal(r.console.total, name === "click" ? 2 : 0);
    assert.equal(result.isError, name === "fill");
    if (name === "click") {
      assert.equal(r.network.events[0].status, 503);
      assert.doesNotMatch(JSON.stringify(r), /hidden|secret/);
    }
    if (name === "fill") assert.match(r.error, /not editable/);
  }
});
test("concurrent calls serialize, late events are marked, missing metrics are explicit", async (t) => {
  const state = fake();
  const c = await connect(t, async () => state);
  state.monitor.cdp.send = async () => {
    throw Error("closed");
  };
  state.page.emit("pageerror", new Error("late"));
  const [one, two] = await Promise.all(
    [1, 2].map(() => c.callTool({ name: "observe", arguments: {} })),
  );
  assert.equal(one.structuredContent.carriedOver.console, 1);
  assert.deepEqual(one.structuredContent.unavailable, [
    "performance.before",
    "performance.after",
  ]);
  assert.equal(two.structuredContent.console.total, 0);
});
test("launch failure returns unavailable data and can be retried", async (t) => {
  let calls = 0;
  const c = await connect(t, async () => {
    if (++calls === 1) throw Error("launch failed");
    return fake();
  });
  const run = () => c.callTool({ name: "observe", arguments: {} });
  const failed = await run();
  assert.equal(failed.isError, true);
  assert.ok(failed.structuredContent.unavailable.includes("browser"));
  assert.equal((await run()).structuredContent.ok, true);
});
