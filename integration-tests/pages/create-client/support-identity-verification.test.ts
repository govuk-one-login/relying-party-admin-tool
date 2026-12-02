import request, { Response } from "supertest";
import TestAgent from "supertest/lib/agent.js";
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

describe("Integration:: support identity verification", () => {
  let token: string | string[] | undefined;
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

      await requestAgent
        .get(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .then((res: Response) => {
          const $ = cheerio.load(res.text);
          token = $("[name=_csrf]").val();
        });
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
    "should return is identity verification supported page",
    async () => {
      const res = await requestAgent.get(
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
          serviceId
        )
      );
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await requestAgent
        .post(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .type("form")
        .send({
          "support-identity-verification": "true",
        });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when support identity verification is empty",
    async () => {
      const res = await requestAgent
        .post(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .type("form")
        .send({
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
    "should redirect to /select-claims when support identity verification is true",
    async () => {
      const res = await requestAgent
        .post(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .type("form")
        .send({
          _csrf: token,
          "support-identity-verification": "true",
        })
        .expect(
          "Location",
          getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS, serviceId)
        );
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /summary when support identity verification is false",
    async () => {
      const res = await requestAgent
        .post(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .type("form")
        .send({
          _csrf: token,
          "support-identity-verification": "false",
        })
        .expect(
          "Location",
          getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId)
        );
      expect(res.statusCode).toBe(302);
    }
  );

  describe("client secret is set", () => {
    let clientSecretRequestAgent: TestAgent;
    let clientSecretToken: string | string[] | undefined;

    integrationTest.beforeAll(async () => {
      clientSecretRequestAgent = request.agent(
        await createTestApp({
          newClientConfig: { clientAuthenticationMethod: "CLIENT_SECRET" },
        })
      );

      await clientSecretRequestAgent
        .get(
          getServicePaths(
            PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
            serviceId
          )
        )
        .then((res: Response) => {
          const $ = cheerio.load(res.text);
          clientSecretToken = $("[name=_csrf]").val();
        });
    });

    integrationTest(
      "should return validation error when support identity verification is true and client secret is set",
      async () => {
        const res = await clientSecretRequestAgent
          .post(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
              serviceId
            )
          )
          .type("form")
          .send({
            _csrf: clientSecretToken,
            "support-identity-verification": "true",
          });
        const $ = cheerio.load(res.text);
        expect(
          $(testComponent("support-identity-verification-error")).text()
        ).toContain(
          "Identity verification cannot be supported if client secret is used as authentication method"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should redirect to /summary when support identity verification is false and client secret is set",
      async () => {
        const res = await clientSecretRequestAgent
          .post(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
              serviceId
            )
          )
          .type("form")
          .send({
            _csrf: clientSecretToken,
            "support-identity-verification": "false",
          })
          .expect(
            "Location",
            getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId)
          );
        expect(res.statusCode).toBe(302);
      }
    );
  });
});
