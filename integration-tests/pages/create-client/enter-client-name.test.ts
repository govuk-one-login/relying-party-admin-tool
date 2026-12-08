import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: enter client name", () => {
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
        PATH_NAMES.CREATE_CLIENT_ENTER_CLIENT_NAME,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return enter client name page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        name: "Test Client",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when name begins with a colon",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "client-name": ":my client",
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("client-name-error")).text()).toContain(
        "Your client name cannot start with ':'"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /select-client-authentication-method when client name is valid",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "client-name": "my client",
      }).expect(
        "Location",
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_SELECT_CLIENT_AUTHENTICATION,
          serviceId
        )
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
