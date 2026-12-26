import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET, POST } from "@/app/api/plans/route";

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "planner-"));
  vi.stubEnv("PLANNER_DATA_DIR", directory);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  rmSync(directory, { recursive: true, force: true });
});
function save(body: string) {
  return POST(
    new Request("http://localhost/api/plans", { method: "POST", body }),
  );
}
it("persists plans between connections and computes blocks on the server", async () => {
  expect(await GET().json()).toEqual([]);
  const response = await save('{"minutes":51,"blocks":999}');
  expect(response.status).toBe(201);
  const expected = { id: 1, minutes: 51, blocks: 3 };
  expect(await response.json()).toEqual(expected);
  expect(await GET().json()).toEqual([expected]);
});
it("returns only the five newest plans", async () => {
  for (let minutes = 1; minutes <= 6; minutes++)
    await save(JSON.stringify({ minutes }));
  expect(await GET().json()).toEqual(
    [6, 5, 4, 3, 2].map((minutes) => ({ minutes, id: minutes, blocks: 1 })),
  );
});
it.each([
  "bad",
  "null",
  "{}",
  '{"minutes":"51"}',
  '{"minutes":0}',
  '{"minutes":481}',
  '{"minutes":1.1}',
])("rejects %s without saving", async (body) => {
  expect((await save(body)).status).toBe(400);
  expect(await GET().json()).toEqual([]);
});
it("does not leak database paths on storage errors", async () => {
  const blocked = join(directory, "file");
  writeFileSync(blocked, "");
  vi.stubEnv("PLANNER_DATA_DIR", blocked);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  for (const response of [GET(), await save('{"minutes":1}')]) {
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: "Plan storage unavailable.",
    });
  }
});
