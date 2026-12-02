import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: edit channel", () => {
  let path: string;
  let nextPath: string;
  let token: string;
  let requestAgent: TestAgent;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      const { userId } = await seedUser();
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_CHANNEL,
        serviceId,
        clientId
      );
      nextPath = getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return edit channel page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        channel: "web",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when channel is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
      });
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
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        channel: "invalid-channel",
      });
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
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        channel: "web",
      });
      expect("Location", nextPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
