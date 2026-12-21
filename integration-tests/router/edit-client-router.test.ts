import { randomBytes } from "crypto";
import { PATH_NAMES } from "../../src/app.constants.js";
import { integrationTest } from "../base.js";
import { createTestApp } from "../helpers/create-test-app.js";
import { getServicePaths } from "../helpers/helpers.js";
import { getCsrfToken, submitForm } from "../helpers/request-helpers.js";
import { permissionsService } from "../../src/services/permissions-service.js";
import { UserPermission } from "../../src/models/permissions.js";
import request from "supertest";
import TestAgent from "supertest/lib/agent.js";

describe("Integration:: edit client router tests", () => {
  let requestAgent: TestAgent;

  const editClientRoutes = Object.entries(PATH_NAMES)
    .filter(([_, v]) =>
      v.includes("/services/:serviceId/clients/:clientId/edit")
    )
    .map(([_, v]) => v);

  let serviceId: string;
  let clientId: string;
  let userId: string;
  let token: string;

  integrationTest.beforeAll(
    async ({ seedServiceWithClient, seedUser, seedUserRelation }) => {
      ({ serviceId, clientId } = await seedServiceWithClient());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );

      // The create service page has no permission check, so we can get a
      // CSRF token for this session there and use it to reach the guard on POSTs
      token = await getCsrfToken(requestAgent, PATH_NAMES.CREATE_SERVICE);
    }
  );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  integrationTest.each(editClientRoutes)(
    "it renders a 403 for a non-existent service ID on route: %s",
    async (route) => {
      const res = await requestAgent.get(
        getServicePaths(route, randomBytes(32).toString("base64url"))
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(editClientRoutes)(
    "it renders a 403 for a non-existent client ID on route: %s",
    async (route) => {
      const res = await requestAgent.get(
        getServicePaths(route, serviceId, randomBytes(32).toString("base64url"))
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(editClientRoutes)(
    "it renders a 403 on GET without integration writer permission on route: %s",
    async (route) => {
      const checkSpy = vi
        .spyOn(permissionsService, "check")
        .mockImplementation(
          async (_userId, permission) =>
            permission !== UserPermission.WRITER_INT
        );

      const res = await requestAgent.get(
        getServicePaths(route, serviceId, clientId)
      );

      expect(checkSpy).toHaveBeenCalledWith(
        userId,
        UserPermission.WRITER_INT,
        serviceId
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(editClientRoutes)(
    "it renders a 403 on POST without integration writer permission on route: %s",
    async (route) => {
      // ATO-3030: This currently mocks the permissions middleware
      // Once we have the real implementation we should remove
      // this mock and setup a bad perms scenario
      const checkSpy = vi
        .spyOn(permissionsService, "check")
        .mockImplementation(
          async (_userId, permission) =>
            permission !== UserPermission.WRITER_INT
        );

      const res = await submitForm(
        requestAgent,
        getServicePaths(route, serviceId, clientId),
        { _csrf: token }
      );

      expect(checkSpy).toHaveBeenCalledWith(
        userId,
        UserPermission.WRITER_INT,
        serviceId
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );
});
