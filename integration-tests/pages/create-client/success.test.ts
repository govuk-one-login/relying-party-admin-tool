import request from "supertest";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import {
  createTestRelation,
  createTestService,
  createTestUser,
  getServicePaths,
} from "../../helpers/helpers.js";
import { randomUUID } from "crypto";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: create client success", () => {
  const existingUserId = randomUUID();
  const serviceId = randomUUID();
  const clientId = randomUUID();

  const existingService = createTestService(serviceId);
  const existingUser = createTestUser(existingUserId);
  const existingRelation = createTestRelation(serviceId, existingUserId);

  integrationTest.beforeAll(
    async ({
      addUserToDynamo,
      addUserRelationToDynamo,
      addServiceToDynamo,
    }) => {
      await addUserToDynamo(existingUser);
      await addUserRelationToDynamo(existingRelation);
      await addServiceToDynamo(existingService);
    }
  );

  integrationTest.afterAll(
    async ({
      deleteUserFromDynamo,
      deleteUserRelationFromDynamo,
      deleteServiceFromDynamo,
    }) => {
      await deleteUserFromDynamo(existingUser);
      await deleteUserRelationFromDynamo(existingRelation);
      await deleteServiceFromDynamo(existingService);
    }
  );

  integrationTest("should return create client success page", async () => {
    const requestAgent = request.agent(
      await createTestApp({ newClientConfig: { clientId } })
    );

    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to 500 when clientId is not present",
    async () => {
      const requestAgent = request.agent(await createTestApp());

      const res = await requestAgent
        .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId))
        .expect("Location", getServicePaths(PATH_NAMES.SERVICE, serviceId));
      expect(res.statusCode).toBe(302);
    }
  );
});
