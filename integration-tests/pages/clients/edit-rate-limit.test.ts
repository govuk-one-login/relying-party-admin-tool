import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit rate limit", () => {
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
      getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId)
    );
  });

  integrationTest("should return edit rate limit page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId),
        {
          "rate-limit": "http://url.com",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when rate limit is negative",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId),
        {
          _csrf: token,
          "rate-limit": "-1",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("rate-limit-error")).text()).toContain(
        "Rate limit must be a positive number"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should return validation error when rate limit is above the max limit",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId),
        {
          _csrf: token,
          "rate-limit": "51",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("rate-limit-error")).text()).toContain(
        "Rate limit must be below the max limit of 50"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients with valid rate limit",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_RATE_LIMIT, serviceId, clientId),
        {
          _csrf: token,
          "rate-limit": "1",
        }
      );
      expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
