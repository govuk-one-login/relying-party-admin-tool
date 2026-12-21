import { randomBytes } from "crypto";
import { PATH_NAMES } from "../../src/app.constants.js";
import { integrationTest } from "../base.js";
import { getServicePaths } from "../helpers/helpers.js";
import { permissionsService } from "../../src/services/permissions-service.js";
import { UserPermission } from "../../src/models/permissions.js";
import request from "supertest";
import TestAgent from "supertest/lib/agent.js";
import { createTestApp } from "../helpers/create-test-app.js";

describe("Integration:: services router tests", () => {
  let requestAgent: TestAgent;
  let serviceId: string;
  let userId: string;

  const serviceRoute = [PATH_NAMES.SERVICE];

  // These routes are guarded per route (router.get), not by a path prefix,
  // so each guarded route must be listed here explicitly
  const guardedRoutes = [
    {
      route: PATH_NAMES.SERVICE,
      permission: UserPermission.READER,
    },
    {
      route: PATH_NAMES.GO_LIVE,
      permission: UserPermission.MANAGER,
    },
  ] as const;

  integrationTest.beforeAll(
    async ({ seedService, seedUser, seedUserRelation }) => {
      ({ serviceId } = await seedService());
      ({ userId } = await seedUser());
      await seedUserRelation(serviceId, userId);

      requestAgent = request.agent(
        await createTestApp({ isAuthenticated: true, userId })
      );
    }
  );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  integrationTest.each(serviceRoute)(
    "it renders a 403 for a non-existent service ID on route: %s",
    async (route) => {
      const res = await requestAgent.get(
        getServicePaths(route, randomBytes(32).toString("base64url"))
      );
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest.each(guardedRoutes)(
    "it redirects to forbidden without $permission permission on route: $route",
    async ({ route, permission }) => {
      // ATO-3030: This currently mocks the permissions middleware
      // Once we have the real implementation we should remove
      // this mock and setup a bad perms scenario
      const checkSpy = vi
        .spyOn(permissionsService, "check")
        .mockImplementation(
          async (_userId, requested) => requested !== permission
        );

      const res = await requestAgent.get(getServicePaths(route, serviceId));

      expect(checkSpy).toHaveBeenCalledWith(userId, permission, serviceId);
      expect(res.statusCode).toBe(302);
      expect(res.headers.location).toBe(PATH_NAMES["403_ERROR"]);
    }
  );
});
