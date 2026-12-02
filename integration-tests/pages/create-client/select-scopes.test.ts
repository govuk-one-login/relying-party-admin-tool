import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: select scopes", () => {
  let token: string;
  let requestAgent: TestAgent;
  let serviceId: string;

  integrationTest.beforeAll(async ({ seedService }) => {
    ({ serviceId } = await seedService());

    const { createApp } = await import("../../../src/app.js");
    requestAgent = request.agent(await createApp());

    token = await getCsrfToken(
      requestAgent,
      getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId)
    );
  });

  integrationTest("should return select scopes page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId),
        {
          "selected-scopes": ["email"],
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest("should fail validation with an invalid scope", async () => {
    const res = await submitForm(
      requestAgent,
      getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId),
      {
        _csrf: token,
        "selected-scopes": "invalid-scope",
      }
    );
    const $ = cheerio.load(res.text);
    expect($(testComponent("selected-scopes-error")).text()).toContain(
      'Invalid scope provided: "invalid-scope"'
    );
    expect(res.statusCode).toBe(400);
  });

  integrationTest(
    "should redirect to /support-identity-verification with valid scope",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES, serviceId),
        {
          _csrf: token,
          "selected-scopes": "email",
        }
      ).expect(
        "Location",
        getServicePaths(
          PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
          serviceId
        )
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
