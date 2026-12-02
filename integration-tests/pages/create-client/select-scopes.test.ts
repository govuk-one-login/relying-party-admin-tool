import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: select scopes", () => {
  let path: string;
  let nextPath: string;
  let token: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId);
      nextPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return select scopes page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "selected-scopes": ["email"],
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest("should fail validation with an invalid scope", async () => {
    const res = await submitForm(requestAgent, path, {
      _csrf: token,
      "selected-scopes": "invalid-scope",
    });
    const $ = cheerio.load(res.text);
    expect($(testComponent("selected-scopes-error")).text()).toContain(
      'Invalid scope provided: "invalid-scope"'
    );
    expect(res.statusCode).toBe(400);
  });

  integrationTest(
    "should redirect to /support-identity-verification with valid scope",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "selected-scopes": "email",
      }).expect("Location", nextPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
