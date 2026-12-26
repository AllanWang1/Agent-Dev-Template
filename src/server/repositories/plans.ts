import { withDatabase } from "@/infrastructure/database";

export function recentPlans() {
  return withDatabase((db) =>
    db
      .prepare("SELECT id, minutes, blocks FROM plans ORDER BY id DESC LIMIT 5")
      .all(),
  );
}
export function insertPlan(minutes: number, blocks: number) {
  return withDatabase((db) =>
    db
      .prepare(
        "INSERT INTO plans (minutes, blocks) VALUES (?, ?) RETURNING id, minutes, blocks",
      )
      .get(minutes, blocks),
  );
}
