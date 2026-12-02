import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit scopes", () => {
  let token: string;
  let requestAgent: TestAgent;
  let serviceId: string;
  let clientId: string;

  integrationTest.beforeAll(async ({ seedServiceWithClient }) => {
    ({ serviceId, clientId } = await seedServiceWithClient());

    const { createApp } = await import("../../../src/app.js");
    requestAgent = request.agent(await createApp());

    token = await getCsrfToken(
      requestAgent,
      getServicePaths(PATH_NAMES.CLIENT_EDIT_SCOPES, serviceId, clientId)
    );
  });

  integrationTest("should return edit scopes page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CLIENT_EDIT_SCOPES, serviceId, clientId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_SCOPES, serviceId, clientId),
        {
          "selected-scopes": "web",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when scopes has an invalid scope",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_SCOPES, serviceId, clientId),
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
    }
  );

  integrationTest("should redirect to /clients with valid scope", async () => {
    const res = await submitForm(
      requestAgent,
      getServicePaths(PATH_NAMES.CLIENT_EDIT_SCOPES, serviceId, clientId),
      {
        _csrf: token,
        "selected-scopes": ["email", "am"],
      }
    );
    expect("Location", getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId));
    expect(res.statusCode).toBe(302);
  });
});
