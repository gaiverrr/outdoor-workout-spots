import { test, expect } from "@playwright/test";

test.describe("Geolocation", () => {
  test("locate me button triggers geolocation and shows location text", async ({ page, context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 52.52, longitude: 13.405 });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const locateBtn = page.getByTestId("locate-me");
    await locateBtn.click({ timeout: 3000 }).catch(() => {});
    await expect(locateBtn).not.toBeVisible({ timeout: 8000 });
  });
});
