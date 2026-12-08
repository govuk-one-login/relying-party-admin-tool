import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { createTestApp } from "../../helpers/create-test-app.js";

describe("Integration:: edit backchannel logout url", () => {
  let path: string;
  let token: string;
  let requestAgent: TestAgent;
  let serviceId: string;
  let clientId: string;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      ({ serviceId, clientId } = await seedServiceWithClient());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);

      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL,
        serviceId,
        clientId
      );

      requestAgent = request.agent(
        await createTestApp({
          isAuthenticated: true,
          userId,
        })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest(
    "should return edit backchannel logout url page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "backchannel-logout-url": "http://url.com",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when url is not a valid url",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "backchannel-logout-url": "not-a-url",
      });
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
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        "backchannel-logout-url": "http://url.com",
      });
      expect("Location", getServicePaths(PATH_NAMES.CLIENT));
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /clients when backchannel url is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
      }).expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
