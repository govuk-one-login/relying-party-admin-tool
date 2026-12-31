import { NextFunction, Request, Response } from "express";
import { getServiceByServiceId } from "../datastores/services-data-store.js";
import { HTTP_STATUS_CODES, PATH_NAMES } from "../app.constants.js";
import { Result } from "../models/result.js";

export const serviceExistsMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceId = req.params.serviceId;

  if (typeof serviceId !== "string") {
    req.log.warn("Invalid service ID in path params");
    res.status(HTTP_STATUS_CODES.FORBIDDEN);
    return res.render("common/errors/403.njk");
  }

  const serviceResult = await Result.tryAsync(() =>
    getServiceByServiceId(serviceId)
  );

  if (!serviceResult.success) {
    req.log.error(
      { err: serviceResult.error, serviceId },
      "Failed to check whether the service exists"
    );
    return res.redirect(PATH_NAMES["500_ERROR"]);
  }

  if (!serviceResult.value) {
    req.log.warn("Unknown service ID in path params");
    res.status(HTTP_STATUS_CODES.FORBIDDEN);
    return res.render("common/errors/403.njk");
  }
  next();
  return;
};
