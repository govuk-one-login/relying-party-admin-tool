import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit id token signing algorithm", () => {
  let path: string;
  let token: string;
  let requestAgent: TestAgent;
  let serviceId: string;
  let clientId: string;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      ({ serviceId, clientId } = await seedServiceWithClient());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_ID_TOKEN_SIGNING_ALGORITHM,
        serviceId,
        clientId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest(
    "should return edit id token signing algorithm page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "id-token-signing-algorithm": "ES256",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when algorithm is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
      });
      const $ = cheerio.load(res.text);
      expect(
        $(testComponent("id-token-signing-algorithm-error")).text()
      ).toContain("ID token signing algorithm is required");
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients when valid id token signing algorithm",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "id-token-signing-algorithm": "ES256",
      }).expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
