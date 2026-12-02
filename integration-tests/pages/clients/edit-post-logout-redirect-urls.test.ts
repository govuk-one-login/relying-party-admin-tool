import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: edit post logout redirect urls", () => {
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
        PATH_NAMES.CLIENT_EDIT_POST_LOGOUT_REDIRECT_URLS,
        serviceId,
        clientId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest(
    "should return edit post logout redirect urls page",
    async () => {
      const res = await requestAgent.get(path);
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "post-logout-redirect-urls": ["test-url.com"],
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should return validation error when redirect url input is not a valid url",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
        "post-logout-redirect-url-input": "not-a-url",
      });
      const $ = cheerio.load(res.text);
      expect(
        $(testComponent("post-logout-redirect-urls-error")).text()
      ).toContain("Your post logout redirect URL must be a valid URL");
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should return validation error when redirect url input already exists in the table",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
        "post-logout-redirect-url-input": "http://url.com",
        "post-logout-redirect-urls": ["http://url.com"],
      });
      const $ = cheerio.load(res.text);
      expect(
        $(testComponent("post-logout-redirect-urls-error")).text()
      ).toContain("You have already added this redirect URL");
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should pass validation and stay on the post logout redirect urls page with valid redirect url input",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
        "post-logout-redirect-url-input": "http://url.com",
      });
      expect(res.statusCode).toBe(200);
    }
  );

  integrationTest(
    "should redirect to /clients with one valid redirect url",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "continue",
        "post-logout-redirect-urls": "http://url.com",
      });
      expect(
        "Location",
        getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId)
      );
      expect(res.statusCode).toBe(302);
    }
  );
});
