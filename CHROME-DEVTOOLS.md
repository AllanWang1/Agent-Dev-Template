# Chrome DevTools MCP

Use Node 24, npm and installed Google Chrome. Run `npm ci` in the project root. Open this folder as a trusted project in Codex and start a fresh session. Check the MCP tool list for chrome-devtools. Codex launches the local pinned server over stdio through .codex/config.toml. There is no separate daemon to start. In other clients use npm with arguments ["--silent","run","mcp:chrome"] and this project as the working directory.

The server uses a temporary headless profile. It does not attach to personal tabs or the Playwright runner. Usage statistics and CrUX lookups are off. Use test data. Browser contents are available to the agent. Remove --headless in package.json and restart the session to watch the browser.

## Try the planner

Run `npm run build && npm run start -- --hostname 127.0.0.1 --port 3100`. Ask the agent to do the following.

> Use chrome-devtools to open http://127.0.0.1:3100 and inspect the console and network. Start an interaction trace without reloading or automatically stopping. Change Task length in minutes from 90 to 25. Wait for 1 block, stop the trace and report the measured data and new errors. Check the layout at 390 by 844 and take a screenshot.

Use list_pages to find the page ID and take_snapshot to get current element IDs. Use list_console_messages and list_network_requests between actions. For an immediate page measurement, evaluate_script can run `() => ({ elements: document.querySelectorAll('*').length, elapsedMs: performance.now() })`. This is a live element count and time since the page time origin, not interaction latency. Trace analysis becomes available after stopping. The server does not directly expose CDP Performance.getMetrics. See DIAGNOSTICS.md for automated samples and the separate Playwright archive. Interactive sessions do not automatically enter that archive.
