import { randomBytes } from "crypto";
import { PATH_NAMES } from "../../src/app.constants.js";
import { integrationTest } from "../base.js";
import { getServicePaths } from "../helpers/helpers.js";
import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { createTestApp } from "../helpers/create-test-app.js";
import { getCsrfToken, submitForm } from "../helpers/request-helpers.js";
import { permissionsService } from "../../src/services/permissions-service.js";
import { UserPermission } from "../../src/models/permissions.js";

describe("Integration:: create client router tests", () => {
  let requestAgent: TestAgent;
  let serviceId: string;
  let userId: string;
  let token: string;

  const createClientRoutes = Object.entries(PATH_NAMES)
    .filter(([_, v]) => v.includes(PATH_NAMES.CREATE_CLIENT))
    .map(([_, v]) => v);

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      ({ serviceId } = await seedService());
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

  integrationTest.each(createClientRoutes)(
    "it renders a 403 for a non-existent service ID on route: %s",
    async (route) => {
      const res = await requestAgent.get(
        getServicePaths(route, randomBytes(32).toString("base64url"))
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(createClientRoutes)(
    "it renders a 403 on GET without integration writer permission on route: %s",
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

      const res = await requestAgent.get(getServicePaths(route, serviceId));

      expect(checkSpy).toHaveBeenCalledWith(
        userId,
        UserPermission.WRITER_INT,
        serviceId
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(createClientRoutes)(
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
        getServicePaths(route, serviceId),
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
