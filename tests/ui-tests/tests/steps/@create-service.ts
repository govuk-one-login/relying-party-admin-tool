import { bdd } from "./fixtures.js";

const { Then } = bdd;

Then("I am taken to the new service page", async ({ page }) => {
  await page.waitForLoadState();
});
