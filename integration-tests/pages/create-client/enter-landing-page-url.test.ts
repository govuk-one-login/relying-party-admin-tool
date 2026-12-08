import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: enter landing page url", () => {
  let path: string;
  let token: string;
  let requestAgent: TestAgent;
  let serviceId: string;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      ({ serviceId } = await seedService());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_ENTER_LANDING_PAGE_URL,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return enter landing page url page", async () => {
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

  integrationTest(
    "should redirect to /levels-of-confidence with a valid url",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "landing-page-url": "http://url.com",
      }).expect(
        "Location",
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
          serviceId
        )
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
