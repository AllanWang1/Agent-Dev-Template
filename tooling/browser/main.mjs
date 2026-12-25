import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.mjs";
const { server, close } = createServer();
server.server.onclose = () => {
  void close();
};
await server.connect(new StdioServerTransport());
