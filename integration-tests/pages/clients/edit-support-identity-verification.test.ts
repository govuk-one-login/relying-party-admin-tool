import request from "supertest";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import TestAgent from "supertest/lib/agent.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";

describe("Integration:: edit support identity verification", () => {
  let token: string;
  let requestAgent: TestAgent;
  let path: string;
  let nextPath: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);

      requestAgent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
        })
      );

      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT,
        serviceId,
        clientId
      );
      nextPath = getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId);
      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest(
    "should return is identity verification supported page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "support-identity-verification": "true",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when support identity verification is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
      });

      const $ = cheerio.load(res.text);
      expect(
        $(testComponent("support-identity-verification-error")).text()
      ).toContain("Choose an option to support identity verification or not");
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /client when support identity verification is valid",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "support-identity-verification": "false",
      }).expect("Location", nextPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
