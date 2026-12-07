import { test as base, createBdd } from "playwright-bdd";
import { env } from "../../env.js";
import type { UUID } from "node:crypto";
import { randomUUID } from "node:crypto";
import { getBaseUrl } from "../../utils/getBaseUrl.js";

export const test = base.extend<
  {
    skips: undefined;
    fails: undefined;
    scenarioData: Record<string, unknown>;
    globalSetup: void;
  },
  {
    featureData: {
      id: UUID;
      [key: string]: unknown;
    };
  }
>({
  skips: [
    async ({ $test, $tags }, use) => {
      $test.skip(
        $tags.includes("@skipDesktop") ||
          $tags.includes(`@skipTarget-${env.TEST_TARGET}`)
      );

      await use(undefined);
    },
    { auto: true },
  ],

  fails: [
    async ({ $test, $tags }, use) => {
      $test.fail(
        $tags.includes("@failDesktop") ||
          $tags.includes(`@failTarget-${env.TEST_TARGET}`)
      );

      await use(undefined);
    },
    { auto: true },
  ],

  javaScriptEnabled: async ({ $tags }, use) => {
    await use(!$tags.includes("@noJs"));
  },

  scenarioData: async ({}, use) => {
    await use({});
  },

  featureData: [
    async ({}, use) => {
      await use({
        id: randomUUID(),
      });
    },
    { scope: "worker" },
  ],
  globalSetup: [
    async ({ page }, use) => {
      await page.goto(`${getBaseUrl()}/services`, {
        waitUntil: "domcontentloaded",
      });
      await page.locator("#account").selectOption({ value: "alice-001" });
      await page.getByRole("button", { name: "Continue to service" }).click();

      await use();
    },
    { auto: true },
  ],
});

export const bdd = createBdd(test);
