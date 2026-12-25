import { it, expect } from "vitest";
import { estimate } from "@/features/estimate";

it.each([
  [1, 1],
  [25, 1],
  [26, 2],
  [480, 20],
] as const)("splits %i minutes into %i blocks", (minutes, blocks) => {
  expect(estimate(minutes)).toBe(blocks);
});
it.each([null, "25", NaN, -1, 0, 1.5, 481])("rejects %j", (value) => {
  expect(estimate(value)).toBeNull();
});
import { formatMinutes } from "@/shared/format";
it("formats a duration", () => { expect(formatMinutes(15)).toBe("15 min"); });
