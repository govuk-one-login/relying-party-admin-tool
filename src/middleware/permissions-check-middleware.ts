import type { NextFunction, Request, Response } from "express";
import { permissionsService } from "../services/permissions-service.js";
import { UserPermission } from "../models/permissions.js";
import { HTTP_STATUS_CODES, PATH_NAMES } from "../app.constants.js";
import { Result } from "../models/result.js";

export const requirePermission =
  (permission: UserPermission) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const serviceId = req.params.serviceId as string;
    // We can assume this is defined as our auth middleware checks it
    const userId = req.session.userId as string;

    const permissionCheckResult = await Result.tryAsync(() =>
      permissionsService.check(userId, permission, serviceId)
    );

    if (!permissionCheckResult.success) {
      req.log.error(permissionCheckResult.error.message);
      return res.redirect(PATH_NAMES["500_ERROR"]);
    }

    if (!permissionCheckResult.value) {
      req.log.warn(
        { serviceId, permission },
        "User does not have required permission"
      );
      res.status(HTTP_STATUS_CODES.FORBIDDEN);
      return res.render("common/errors/403.njk");
    }

    next();
  };
