# Local SQLite example

Use Node 24 and npm ci. Start npm run dev, enter minutes, click Save plan and reload. The browser previews the result locally. GET /api/estimate?minutes=51 remains a stateless calculation. POST /api/plans accepts a JSON object with numeric minutes from 1 to 480 and computes blocks on the server. GET /api/plans returns the latest five rows, newest first. Older rows stay in the database.

The first read or write creates .data/planner.sqlite. PLANNER_DATA_DIR overrides the directory. Keep the file outside public/. The demo shares one history across visitors and has no authentication. Use only sample data locally. It requires a writable persistent Node filesystem. SQLite operations are synchronous and suited to this small example. Use a persistent database service for ephemeral or distributed deployments.

## Import examples

| File | Allowed | Rejected by ESLint |
| --- | --- | --- |
| src/app/History.tsx | fetch("/api/plans") | import "@/server/repositories/plans" |
| src/app/api/plans/route.ts | import { recentPlans } from "@/server/repositories/plans" | import "@/infrastructure/database" |
| src/server/repositories/plans.ts | import { withDatabase } from "@/infrastructure/database" | import "node:sqlite" |
| src/infrastructure/database/index.ts | import { DatabaseSync } from "node:sqlite" | import "@/features/estimate/private" |

These rules check imports. They do not replace authorization or runtime input validation. Repository queries bind parameters. The API validates inputs before writing. The example deliberately keeps SQL in the repository and connection setup and schema creation in infrastructure.

Run npm run test:rules for allowed and forbidden imports. Run npm test for integration tests with temporary databases. Playwright uses .data/e2e to avoid changing your development history.
