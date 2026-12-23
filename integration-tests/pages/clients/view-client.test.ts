import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: client page", () => {
  let path: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );
    }
  );

  integrationTest("should return view client page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });
});
