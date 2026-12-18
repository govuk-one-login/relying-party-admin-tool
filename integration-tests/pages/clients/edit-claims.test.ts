import request from "supertest";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import TestAgent from "supertest/lib/agent.js";

describe("Integration:: edit claims", () => {
  let path: string;
  let nextPath: string;
  let token: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);

      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_CLAIMS,
        serviceId,
        clientId
      );
      nextPath = getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId);

      requestAgent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
        })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return edit claims page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "selected-claims": ["https://vocab.account.gov.uk/v1/coreIdentityJWT"],
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when claims has an invalid claim",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "selected-claims": "invalid-claim",
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("selected-claims-error")).text()).toContain(
        'Invalid claim provided: "invalid-claim"'
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest("should redirect to /clients with valid claim", async () => {
    const res = await submitForm(requestAgent, path, {
      _csrf: token,
      "selected-claims": ["https://vocab.account.gov.uk/v1/coreIdentityJWT"],
    }).expect("Location", nextPath);
    expect(res.statusCode).toBe(302);
  });
});
