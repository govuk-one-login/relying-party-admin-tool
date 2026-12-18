import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: go live", () => {
  let path: string;
  let nextPath: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      path = getServicePaths(PATH_NAMES.GO_LIVE, serviceId);
      nextPath = getServicePaths(PATH_NAMES.GO_LIVE, serviceId);
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);

      requestAgent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
        })
      );
    }
  );

  integrationTest("should return go live page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });
});
