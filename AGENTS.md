# Working in this starter

- Describe observable acceptance criteria before implementing. Clarify ambiguities that would materially change behavior.
- Keep routes thin. Put domain behavior in src/features/<name> and expose it from index.ts. Shared modules cannot depend on app, server or features.
- For a defect, reproduce it with a failing test first. For a feature, exercise both successful and invalid inputs.
- Run npm run verify:full before completion. Fix the underlying problem and rerun. Report any missing checks.
- Preserve assertions, coverage thresholds, type checks, lint settings and CI unless changing them is part of the request. Never suppress failures to get a green run.
- For UI changes, review the rendered desktop and mobile layouts against the requested behavior.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
