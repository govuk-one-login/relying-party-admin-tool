import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { getCsrfToken, submitForm } from "../../helpers/request-helpers.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import { createTestApp } from "../../helpers/create-test-app.js";
import { getServicePaths, testComponent } from "../../helpers/helpers.js";

describe("Integration:: enter redirect urls", () => {
  let path: string;
  let selectScopesPath: string;
  let token: string;
  let requestAgent: TestAgent;
  let userId: string;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      const { serviceId } = await seedService();
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);
      path = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_ENTER_REDIRECT_URLS,
        serviceId
      );
      selectScopesPath = getServicePaths(
        PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES,
        serviceId
      );

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      token = await getCsrfToken(requestAgent, path);
    }
  );

  integrationTest("should return enter redirect urls page", async () => {
    const res = await requestAgent.get(path);
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await submitForm(requestAgent, path, {
        "redirect-urls": ["http://url.com"],
        action: "continue",
      });
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when redirect url input is empty",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "add",
      });
      const $ = cheerio.load(res.text);
      expect($(testComponent("redirect-urls-error")).text()).toContain(
        "Enter a redirect URL"
      );
      expect(res.statusCode).toBe(400);
    }
  );

  integrationTest(
    "should fail validation when redirect url already exists in the table",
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

  integrationTest("should fail validation when table is empty", async () => {
    const res = await submitForm(requestAgent, path, {
      _csrf: token,
      action: "continue",
    });
    const $ = cheerio.load(res.text);
    expect($(testComponent("redirect-urls-error")).text()).toContain(
      "You must have at least one redirect URL"
    );
    expect(res.statusCode).toBe(400);
  });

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
    "should redirect to /select-scopes with one valid redirect url",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "continue",
        "redirect-urls": "http://url.com",
      }).expect("Location", selectScopesPath);
      expect(res.statusCode).toBe(302);
    }
  );

  integrationTest(
    "should redirect to /select-scopes with multiple valid redirect urls",
    async () => {
      const res = await submitForm(requestAgent, path, {
        _csrf: token,
        action: "continue",
        "redirect-urls": ["http://url.com", "http://url2.com"],
      }).expect("Location", selectScopesPath);
      expect(res.statusCode).toBe(302);
    }
  );
});
