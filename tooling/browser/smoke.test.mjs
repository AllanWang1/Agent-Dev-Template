import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("stdio client receives a real click, console error, 503 and performance samples", async (t) => {
  const site = createServer((req, res) => {
    if (req.url === "/failed") {
      res.writeHead(503);
      res.end();
      return;
    }
    res.setHeader("Content-Type", "text/html");
    res.end(
      `<button id="test" onclick="console.error('smoke marker');this.innerText='Complete';fetch('/failed')">Start</button>`,
    );
  });
  await new Promise((resolve) => site.listen(0, "127.0.0.1", resolve));
  t.after(() => site.close());
  const client = new Client({ name: "smoke", version: "1" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["tooling/browser/main.mjs"],
      env: process.env,
    }),
  );
  t.after(() => client.close());
  const tools = await client.listTools();
  assert.equal(tools.tools.length, 7);
  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    const r = result.structuredContent;
    assert.ok(r.ok, r.error);
    return r;
  };
  const url = "http://127.0.0.1:" + site.address().port;
  await call("navigate", { url });
  const r = await call("click", { selector: "#test" });
  assert.match(r.ui, /Complete/);
  assert.ok(r.console.events.some((e) => e.text === "smoke marker"));
  assert.ok(r.network.events.some((e) => e.status === 503));
  assert.ok(r.performance.before.Nodes > 0);
  assert.ok(r.performance.after.Nodes > 0);
});
