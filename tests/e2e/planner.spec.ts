import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("updates the plan and recovers from invalid input", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(response.url());
  });
  await page.goto("/");
  const input = page.getByLabel("Task length in minutes");
  await expect(page.getByRole("status")).toHaveText("4 blocks");
  await input.fill("0");
  await expect(page.getByRole("status")).toContainText("whole number");
  await input.fill("25");
  await expect(page.getByRole("status")).toHaveText("1 block");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("passes automated accessibility checks", async ({ page }) => {
  await page.goto("/");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
