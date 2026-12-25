export function estimate(minutes: unknown): number | null {
  if (
    typeof minutes !== "number" ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 480
  ) {
    return null;
  }
  return Math.ceil(minutes / 25);
}
