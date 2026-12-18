import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: select claims", () => {
  let path: string;
  let nextPath: string;
  let token: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS, serviceId);
      nextPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_ENTER_LANDING_PAGE_URL,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return select claims page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "selected-claims": ["https://vocab.account.gov.uk/v1/passport"],
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when invalid claim added",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "selected-claims": ["not-a-claim"],
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("selected-claims-error")).text()).toContain(
        'Invalid claim provided: "not-a-claim"'
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /enter-landing-page-url with valid claims",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "selected-claims": ["https://vocab.account.gov.uk/v1/coreIdentityJWT"],
      }).expect("Location", nextPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
