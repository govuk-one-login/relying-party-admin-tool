import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit sector identifier uri", () => {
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
      getServicePaths(
        PATH_NAMES.CLIENT_EDIT_SECTOR_IDENTIFIER_URI,
        serviceId,
        clientId
      )
    );
  });

  integrationTest("should return edit sector identifier uri page", async () => {
    const res = await requestAgent.get(
      getServicePaths(
        PATH_NAMES.CLIENT_EDIT_SECTOR_IDENTIFIER_URI,
        serviceId,
        clientId
      )
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_SECTOR_IDENTIFIER_URI,
          serviceId,
          clientId
        ),
        {
          "sector-identifier-uri": "test-url.com",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when uri is not a valid uri",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_SECTOR_IDENTIFIER_URI,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "sector-identifier-uri": "not-a-uri",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("sector-identifier-uri-error")).text()).toContain(
        "Your sector identifier URI must be a valid URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients when valid sector identifier uri",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_SECTOR_IDENTIFIER_URI,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "sector-identifier-uri": "http://url.com",
        }
      ).expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
