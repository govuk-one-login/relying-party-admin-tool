import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import {
  createTestRelation,
  createTestService,
  createTestUser,
  getServicePaths,
} from "../../helpers/helpers.js";
import { randomUUID } from "crypto";

describe("Integration:: create client", () => {
  let token: string;
  let requestAgent: TestAgent;
  const existingUserId = randomUUID();
  const serviceId = randomUUID();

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

      const { createApp } = await import("../../../src/app.js");
      requestAgent = request.agent(await createApp());

      token = await getCsrfToken(
        requestAgent,
        getServicePaths(PATH_NAMES.CREATE_CLIENT, serviceId)
      );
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

  integrationTest("should return create client page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CREATE_CLIENT, serviceId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CREATE_CLIENT, serviceId)
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );
});
