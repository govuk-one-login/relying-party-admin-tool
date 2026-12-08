import request from "supertest";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths } from "../../helpers/helpers.js";
import { randomUUID } from "crypto";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: create client success", () => {
  let path: string;
  let serviceId: string;
  let userId: string;
  const clientId = randomUUID();

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      ({ serviceId } = await seedService());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId);
    }
  );

  integrationTest("should return create client success page", async () => {
    const requestAgent = request.agent(
      await createTestApp({
        isAuthenticated: true,
        userId,
        newClientConfig: { clientId },
      })
    );

    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to 500 when clientId is not present",
    async () => {
      const requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      const res = await requestAgent
        .get(path)
        .expect("Location", getServicePaths(PATH_NAMES.SERVICE, serviceId));
      expect(res.statusCode).toBe(302);
    }
  );
});
