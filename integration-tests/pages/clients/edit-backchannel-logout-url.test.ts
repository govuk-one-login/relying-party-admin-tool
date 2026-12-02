import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit backchannel logout url", () => {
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
        PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
        serviceId,
        clientId
      )
    );
  });

  integrationTest(
    "should return edit backchannel logout url page",
    async () => {
      const res = await requestAgent.get(
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
          serviceId,
          clientId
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
          PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
          serviceId,
          clientId
        ),
        {
          "backchannel-logout-url": "http://url.com",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when url is not a valid url",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "backchannel-logout-url": "not-a-url",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("backchannel-logout-url-error")).text()).toContain(
        "Your backchannel logout URL must be a valid URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients when valid backchannel url",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
          "backchannel-logout-url": "http://url.com",
        }
      );
      expect("Location", getServicePaths(PATH_NAMES.CLIENT));
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /clients when backchannel url is empty",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(
          PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
          serviceId,
          clientId
        ),
        {
          _csrf: token,
        }
      ).expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
