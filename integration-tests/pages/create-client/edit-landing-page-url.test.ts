import request, { Response } from "supertest";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";

describe("Integration:: edit landing page url", () => {
  let token: string | string[] | undefined;
  let requestAgent: TestAgent;
  let path: string;
  let nextPath: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);

      path = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_EDIT_LANDING_PAGE_URL,
        serviceId,
        clientId
      );
      nextPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SUMMARY,
        serviceId,
        clientId
      );

      requestAgent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
        })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return edit landing page url page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "landing-page-url": "http://url.com",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when landing page url is not a URL",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "landing-page-url": "not-a-url",
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("landing-page-url-error")).text()).toContain(
        "Your landing page URL must be a valid URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest("should redirect to /summary with a valid url", async () => {
    const res = await submitForm(requestAgent, path, {
      _csrf: token,
      "landing-page-url": "http://url.com",
    }).expect("Location", nextPath);
    expect(res.statusCode).toBe(302);
  });
});
