import { expect } from "@playwright/test";
import { bdd } from "./fixtures";

const { Then } = bdd;

export const PRODUCT_PAGE_BASE_URL: Record<string, string> = {
  local: "http://localhost:3000",
  dev: "https://development.sign-in.service.gov.uk",
  build: "https://build.sign-in.service.gov.uk",
  staging: "https://staging.sign-in.service.gov.uk",
  integration: "https://integration.sign-in.service.gov.uk",
  production: "https://sign-in.service.gov.uk",
};

Then(
  "the page contains the link to register your interest",
  async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "register your interest" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "register your interest" })
    ).toHaveAttribute(
      "href",
      `${PRODUCT_PAGE_BASE_URL[process.env.ENVIRONMENT ?? "local"]}/register`
    );
  }
);
