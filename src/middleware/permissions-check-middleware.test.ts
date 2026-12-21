import { NextFunction, Request, Response } from "express";
import { ClientEnvironment } from "../models/client-environment.js";
import { permissionsService } from "../services/permissions-service.js";
import {
  checkIntegrationWriterPermissionsMiddleware,
  checkManagerPermissionsMiddleware,
  checkReaderPermissionsMiddleware,
} from "./permissions-check-middleware.js";

describe("check-permissions-middleware", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  const testUserId = "test-user-id";
  const testServiceId = "test-service-id";

  beforeEach(() => {
    req = {
      params: {
        serviceId: testServiceId,
      },
      session: {
        userId: testUserId,
      },
      log: {
        debug: vi.fn(() => {}),
        info: vi.fn(() => {}),
        warn: vi.fn(() => {}),
        error: vi.fn(() => {}),
      },
    } as unknown as Request;
    res = { redirect: vi.fn(() => {}) };
    next = vi.fn(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("checkManagerPermissionsMiddleware", () => {
    it("should validate user", async () => {
      const checkSpy = vi
        .spyOn(permissionsService, "checkUserHasManagerPermissions")
        .mockResolvedValue(true);

      await checkManagerPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(checkSpy).toHaveBeenCalledWith(testUserId, testServiceId);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it("should redirect to 403 if user permissions check fails", async () => {
      vi.spyOn(
        permissionsService,
        "checkUserHasManagerPermissions"
      ).mockResolvedValue(false);

      await checkManagerPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/forbidden");
    });

    it("should redirect to 500 if user permissions database call fails", async () => {
      vi.spyOn(permissionsService, "checkUserHasManagerPermissions").mockThrow(
        "test-database-fail"
      );

      await checkManagerPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/error");
    });
  });

  describe("checkIntegrationWriterPermissionsMiddleware", () => {
    it("should validate user", async () => {
      const checkSpy = vi
        .spyOn(permissionsService, "checkUserHasWriterPermissions")
        .mockResolvedValue(true);

      await checkIntegrationWriterPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(checkSpy).toHaveBeenCalledWith(
        testUserId,
        testServiceId,
        ClientEnvironment.INTEGRATION
      );
      expect(next).toHaveBeenCalledTimes(1);
    });

    it("should redirect to 403 if user permissions check fails", async () => {
      vi.spyOn(
        permissionsService,
        "checkUserHasWriterPermissions"
      ).mockResolvedValue(false);

      await checkIntegrationWriterPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/forbidden");
    });

    it("should redirect to 500 if user permissions database call fails", async () => {
      vi.spyOn(permissionsService, "checkUserHasWriterPermissions").mockThrow(
        "test-database-fail"
      );

      await checkIntegrationWriterPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/error");
    });
  });

  describe("checkReaderPermissionsMiddleware", () => {
    it("should validate user", async () => {
      const checkSpy = vi
        .spyOn(permissionsService, "checkUserHasReaderPermissions")
        .mockResolvedValue(true);

      await checkReaderPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(checkSpy).toHaveBeenCalledWith(testUserId, testServiceId);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it("should redirect to 403 if user permissions check fails", async () => {
      vi.spyOn(
        permissionsService,
        "checkUserHasReaderPermissions"
      ).mockResolvedValue(false);

      await checkReaderPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/forbidden");
    });

    it("should redirect to 500 if user permissions database call fails", async () => {
      vi.spyOn(permissionsService, "checkUserHasReaderPermissions").mockThrow(
        "test-database-fail"
      );

      await checkReaderPermissionsMiddleware(
        req as Request,
        res as Response,
        next
      );

      expect(res.redirect).toHaveBeenCalledWith("/error");
    });
  });
});
