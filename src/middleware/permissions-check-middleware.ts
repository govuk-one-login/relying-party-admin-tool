import type { NextFunction, Request, Response } from "express";
import { permissionsService } from "../services/permissions-service.js";
import { ClientEnvironment } from "../models/client-environment.js";
import { PATH_NAMES } from "../app.constants.js";
import { Result } from "../models/result.js";

export const checkManagerPermissionsMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceId = req.params.serviceId as string;
  // We can assume this is defined as our auth middleware checks it
  const userId = req.session.userId as string;

  const permissionCheckResult = await Result.tryAsync(() =>
    permissionsService.checkUserHasManagerPermissions(userId, serviceId)
  );

  if (!permissionCheckResult.success) {
    req.log.error(permissionCheckResult.error.message);
    return res.redirect(PATH_NAMES["500_ERROR"]);
  }

  const isPermitted = permissionCheckResult.value;

  if (!isPermitted) {
    req.log.warn(
      {
        serviceId,
      },
      "User does not have manager permissions"
    );
    return res.redirect(PATH_NAMES["403_ERROR"]);
  }
  next();
};

export const checkIntegrationWriterPermissionsMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceId = req.params.serviceId as string;
  // We can assume this is defined as our auth middleware checks it
  const userId = req.session.userId as string;

  const permissionCheckResult = await Result.tryAsync(() =>
    permissionsService.checkUserHasWriterPermissions(
      userId,
      serviceId,
      ClientEnvironment.INTEGRATION
    )
  );

  if (!permissionCheckResult.success) {
    req.log.error(permissionCheckResult.error.message);
    return res.redirect(PATH_NAMES["500_ERROR"]);
  }

  const isPermitted = permissionCheckResult.value;

  if (!isPermitted) {
    req.log.warn(
      {
        serviceId,
      },
      "User does not have permissions to write to integration client"
    );
    return res.redirect(PATH_NAMES["403_ERROR"]);
  }
  next();
};

export const checkReaderPermissionsMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceId = req.params.serviceId as string;
  // We can assume this is defined as our auth middleware checks it
  const userId = req.session.userId as string;

  const permissionCheckResult = await Result.tryAsync(() =>
    permissionsService.checkUserHasReaderPermissions(userId, serviceId)
  );

  if (!permissionCheckResult.success) {
    req.log.error(permissionCheckResult.error.message);
    return res.redirect(PATH_NAMES["500_ERROR"]);
  }

  const isPermitted = permissionCheckResult.value;

  if (!isPermitted) {
    req.log.warn(
      {
        serviceId,
      },
      "User does not have permissions to read to service"
    );
    return res.redirect(PATH_NAMES["403_ERROR"]);
  }

  next();
};
