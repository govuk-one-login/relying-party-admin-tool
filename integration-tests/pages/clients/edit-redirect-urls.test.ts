import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";
import { User } from "../../../src/models/user.js";
import { UserPermission } from "../../../src/models/permissions.js";
import { Relation } from "../../../src/models/relation.js";
import { Service } from "../../../src/models/service.js";

describe("Integration:: edit redirect urls", () => {
  let path: string;
  let clientPath: string;
  let token: string;
  let requestAgent: TestAgent;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      const { serviceId, clientId } = await seedServiceWithClient();
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CLIENT_EDIT_REDIRECT_URLS,
        serviceId,
        clientId
      );
      clientPath = getServicePaths(PATH_NAMES.CLIENT, serviceId, clientId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return edit redirect urls page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "redirect-urls": ["test-url.com"],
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
        "redirect-url-input": "not-a-url",
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("redirect-urls-error")).text()).toContain(
        "Your redirect URL must be a valid URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should return validation error when redirect url input is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
      });
      const $ = cheerio.load(res.text);
      expect(res.statusCode).toBe(400);
      expect($(testComponent("redirect-urls-error")).text()).toContain(
        "Enter a redirect URL"
      );
    }
  );

  integrationTest(
    "should return validation error when redirect url input already exists in the table",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
        "redirect-url-input": "http://url.com",
        "redirect-urls": ["http://url.com"],
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("redirect-urls-error")).text()).toContain(
        "You have already added this redirect URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should pass validation and stay on the redirect urls page with valid redirect url input",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
        "redirect-url-input": "http://url.com",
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
        "redirect-urls": "http://url.com",
      });
      expect("Location", clientPath);
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /clients with multiple valid redirect urls",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "continue",
        "redirect-urls": ["http://url.com", "http://url2.com"],
      }).expect("Location", clientPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
