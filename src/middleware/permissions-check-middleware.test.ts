import { NextFunction, Request, Response } from "express";
import { UserPermission } from "../models/permissions.js";
import { permissionsService } from "../services/permissions-service.js";
import { requirePermission } from "./permissions-check-middleware.js";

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
    res = {
      redirect: vi.fn(() => {}),
      status: vi.fn(() => {}),
      render: vi.fn(() => {}),
    } as unknown as Response;
    next = vi.fn(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each(Object.values(UserPermission))(
    "requirePermission(%s)",
    (permission) => {
      it("should call next if the user has the permission", async () => {
        const checkSpy = vi
          .spyOn(permissionsService, "check")
          .mockResolvedValue(true);

        await requirePermission(permission)(
          req as Request,
          res as Response,
          next
        );

        expect(checkSpy).toHaveBeenCalledWith(
          testUserId,
          permission,
          testServiceId
        );
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.redirect).not.toHaveBeenCalled();
      });

      it("should render the 403 page with a 403 status if the user does not have the permission", async () => {
        vi.spyOn(permissionsService, "check").mockResolvedValue(false);

        await requirePermission(permission)(
          req as Request,
          res as Response,
          next
        );

        expect(res.status).toHaveBeenCalledWith(403);
        expect(res.render).toHaveBeenCalledWith("common/errors/403.njk");
        expect(res.redirect).not.toHaveBeenCalled();
        expect(req.log?.warn).toHaveBeenCalledWith(
          { serviceId: testServiceId, permission },
          "User does not have required permission"
        );
        expect(next).not.toHaveBeenCalled();
      });

      it("should redirect to 500 if the permissions check throws", async () => {
        vi.spyOn(permissionsService, "check").mockRejectedValue(
          new Error("test-database-fail")
        );

        await requirePermission(permission)(
          req as Request,
          res as Response,
          next
        );

        expect(res.redirect).toHaveBeenCalledWith("/error");
        expect(req.log?.error).toHaveBeenCalledWith("test-database-fail");
        expect(next).not.toHaveBeenCalled();
      });
    }
  );
});
