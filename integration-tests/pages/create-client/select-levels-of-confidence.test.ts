import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import {
  createTestRelation,
  createTestService,
  createTestUser,
  getServicePaths,
  testComponent,
} from "../../helpers/helpers.js";
import { randomUUID } from "crypto";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: select levels of confidence", () => {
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

  integrationTest(
    "should return select levels of confidence page",
    async () => {
      const res = await requestAgent.get(
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
          serviceId
        )
      );
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
          serviceId
        ),
        {
          "selected-loc": ["P2"],
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  describe("identity verification is supported", () => {
    let identityVerificationSupportedRequestAgent: TestAgent;
    let identityVerificationSupportedToken: string;

    integrationTest.beforeAll(async () => {
      identityVerificationSupportedRequestAgent = request.agent(
        await createTestApp({
          newClientConfig: { isIdentityVerificationSupported: true },
        })
      );

      identityVerificationSupportedToken = await getCsrfToken(
        identityVerificationSupportedRequestAgent,
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
          serviceId
        )
      );
    });

    integrationTest(
      "should fail validation with empty level-of-confidence",
      async () => {
        const res = await submitForm(
          identityVerificationSupportedRequestAgent,
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
            serviceId
          ),
          {
            _csrf: identityVerificationSupportedToken,
          }
        );
        const $ = cheerio.load(res.text);
        expect($(testComponent("selected-locs-error")).text()).toContain(
          "You must select one level of confidence"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should redirect to /summary with valid level-of-confidence",
      async () => {
        const res = await submitForm(
          identityVerificationSupportedRequestAgent,
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
            serviceId
          ),
          {
            _csrf: identityVerificationSupportedToken,
            "selected-locs": "P2",
          }
        ).expect(
          "Location",
          getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId)
        );
        expect(res.statusCode).toBe(302);
      }
    );
  });

  describe("identity verification is not supported", () => {
    let identityVerificationNotSupportedRequestAgent: TestAgent;
    let identityVerificationNotSupportedToken: string;

    integrationTest.beforeAll(async () => {
      identityVerificationNotSupportedRequestAgent = request.agent(
        await createTestApp({
          newClientConfig: { isIdentityVerificationSupported: false },
        })
      );

      identityVerificationNotSupportedToken = await getCsrfToken(
        identityVerificationNotSupportedRequestAgent,
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
          serviceId
        )
      );
    });

    integrationTest(
      "should fail validation with P1 level of confidence",
      async () => {
        const res = await submitForm(
          identityVerificationNotSupportedRequestAgent,
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
            serviceId
          ),
          {
            _csrf: identityVerificationNotSupportedToken,
            "selected-locs": "P1",
          }
        );
        const $ = cheerio.load(res.text);
        expect($(testComponent("selected-locs-error")).text()).toContain(
          "Identity verification must be supported"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should redirect to /summary with P0 level of confidence",
      async () => {
        const res = await submitForm(
          identityVerificationNotSupportedRequestAgent,
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
            serviceId
          ),
          {
            _csrf: identityVerificationNotSupportedToken,
            "selected-locs": "P0",
          }
        ).expect(
          "Location",
          getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId)
        );
        expect(res.statusCode).toBe(302);
      }
    );
  });
});
