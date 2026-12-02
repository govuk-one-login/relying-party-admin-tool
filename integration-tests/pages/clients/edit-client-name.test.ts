import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit client name", () => {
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
      getServicePaths(PATH_NAMES.CLIENT_EDIT_CLIENT_NAME, serviceId, clientId)
    );
  });

  integrationTest("should return edit client name page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CLIENT_EDIT_CLIENT_NAME, serviceId, clientId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_CLIENT_NAME,
          serviceId,
          clientId
        ),
        {
          "client-name": "Test name",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when client name is empty",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_CLIENT_NAME,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "client-name": "",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("client-name-error")).text()).toContain(
        "Enter your client name"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients with valid client name",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_CLIENT_NAME,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "client-name": "Test client",
        }
      );
      expect("Location", getServicePaths(PATH_NAMES.CLIENT));
      expect(res.statusCode).toBe(302);
    }
  );
});
