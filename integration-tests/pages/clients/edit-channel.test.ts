import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit channel", () => {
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
      getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId)
    );
  });

  integrationTest("should return edit channel page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId),
        {
          channel: "web",
        }
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when channel is empty",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId),
        {
          _csrf: token,
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("channel-error")).text()).toContain(
        "Channel is required"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should return validation error when channel is an invalid channel",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId),
        {
          _csrf: token,
          channel: "invalid-channel",
        }
      );
      const $ = cheerio.load(res.text);
      expect($(testComponent("channel-error")).text()).toContain(
        'Invalid channel provided: "invalid-channel"'
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should redirect to /clients when valid channel",
    async () => {
      const res = await submitForm(
        requestAgent,
        getServicePaths(PATH_NAMES.CLIENT_EDIT_CHANNEL, serviceId, clientId),
        {
          _csrf: token,
          channel: "web",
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
