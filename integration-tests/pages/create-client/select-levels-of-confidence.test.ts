import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: select levels of confidence", () => {
  let requestAgent: TestAgent;
  let userId: string;
  let path: string;
  let summaryPath: string;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
        serviceId
      );
      summaryPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SUMMARY,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );
    }
  );

  integrationTest(
    "should return select levels of confidence page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "selected-locs": "P2",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  describe("identity verification is supported", () => {
    let agent: TestAgent;
    let token: string;

    integrationTest.beforeAll(async () => {
      agent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
          newClientConfig: { isIdentityVerificationSupported: true },
        })
      );
      token = await getCsrfToken(agent, path);
    });

    integrationTest(
      "should fail validation with empty level-of-confidence",
      async () => {
        const res = await submitForm(agent, path, { _csrf: token });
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
        const res = await submitForm(agent, path, {
          _csrf: token,
          "selected-locs": "P2",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );
  });

  describe("identity verification is not supported", () => {
    let agent: TestAgent;
    let token: string;

    integrationTest.beforeAll(async () => {
      agent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
          newClientConfig: { isIdentityVerificationSupported: false },
        })
      );
      token = await getCsrfToken(agent, path);
    });

    integrationTest(
      "should fail validation with P1 level of confidence",
      async () => {
        const res = await submitForm(agent, path, {
          _csrf: token,
          "selected-locs": "P1",
        });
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
        const res = await submitForm(agent, path, {
          _csrf: token,
          "selected-locs": "P0",
        }).expect("Location", summaryPath);
        expect(res.statusCode).toBe(302);
      }
    );
  });
});
