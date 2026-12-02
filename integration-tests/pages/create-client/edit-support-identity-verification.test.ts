import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: support identity verification", () => {
  let path: string;
  let summaryPath: string;
  let selectClaimsPath: string;
  let token: string;
  let requestAgent: TestAgent;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT,
        serviceId
      );
      summaryPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SUMMARY,
        serviceId
      );
      selectClaimsPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest(
    "should return is identity verification supported page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "support-identity-verification": "true",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when support identity verification is empty",
    async () => {
      const res = await submitForm(requestAgent, path, { _csrf: token });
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
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "support-identity-verification": "true",
      }).expect("Location", selectClaimsPath);
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /summary when support identity verification is false",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "support-identity-verification": "false",
      }).expect("Location", summaryPath);
      expect(res.statusCode).toBe(302);
    }
  );

  describe("client secret is set", () => {
    let agent: TestAgent;
    let agentToken: string;

    integrationTest.beforeAll(async () => {
      agent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
          newClientConfig: { clientAuthenticationMethod: "CLIENT_SECRET" },
        })
      );
      agentToken = await getCsrfToken(agent, path);
    });

    integrationTest(
      "should return validation error when support identity verification is true and client secret is set",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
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
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
          "support-identity-verification": "false",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );
  });

  describe("support identity verification is false", () => {
    let agent: TestAgent;
    let agentToken: string;

    integrationTest.beforeAll(async () => {
      agent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
          newClientConfig: { isIdentityVerificationSupported: false },
        })
      );
      agentToken = await getCsrfToken(agent, path);
    });

    integrationTest(
      "should redirect to /select-claims when support identity verification changes to true",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
          "support-identity-verification": "true",
        }).expect("Location", selectClaimsPath);
        expect(res.statusCode).toBe(302);
      }
    );

    integrationTest(
      "should redirect to /summary when support identity verification does not change",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
          "support-identity-verification": "false",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );
  });

  describe("support identity verification is true", () => {
    let agent: TestAgent;
    let agentToken: string;

    integrationTest.beforeAll(async () => {
      agent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
          newClientConfig: { isIdentityVerificationSupported: true },
        })
      );
      agentToken = await getCsrfToken(agent, path);
    });

    integrationTest(
      "should redirect to /summary when support identity verification changes to false",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
          "support-identity-verification": "false",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );

    integrationTest(
      "should redirect to /summary when support identity verification does not change",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: agentToken,
          "support-identity-verification": "true",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );
  });
});
