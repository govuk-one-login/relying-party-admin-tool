import { randomBytes } from "crypto";
import { PATH_NAMES } from "../../src/app.constants.js";
import { integrationTest } from "../base.js";
import { createTestApp } from "../helpers/create-test-app.js";
import { getServicePaths } from "../helpers/helpers.js";
import request from "supertest";
import TestAgent from "supertest/lib/agent.js";

describe("Integration:: services router tests", () => {
  let requestAgent: TestAgent;

  const serviceRoute = [PATH_NAMES.SERVICE];

  let serviceId: string;

  let userId: string;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      ({ serviceId } = await seedService());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );
    }
  );

  integrationTest.each(serviceRoute)(
    "it renders a 403 for a non-existent service ID on route: %s",
    async (route) => {
      const res = await requestAgent.get(
        getServicePaths(route, randomBytes(32).toString("base64url"))
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );
});
