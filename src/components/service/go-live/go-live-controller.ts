import type { Request, Response } from "express";
import { ExpressRouteFunc } from "../../../types.js";
import { PATH_NAMES } from "../../../app.constants.js";
import { getServiceByServiceId } from "../../../datastores/services-data-store.js";
import { Result } from "../../../models/result.js";

export const goLiveGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response): Promise<void> => {
    const serviceId = req.params.serviceId as string;

    const serviceBaseUrl = `/services/${serviceId}`;

    const sideNavItems = [
      {
        active: false,
        text: "Clients",
        href: serviceBaseUrl,
      },
      {
        active: true,
        text: "Go live",
        href: req.path,
      },
      {
        active: false,
        text: "Team members",
        href: serviceBaseUrl + "/team-members",
      },
    ];

    const serviceResult = await Result.tryAsync(() =>
      getServiceByServiceId(serviceId)
    );

    if (!serviceResult.success) {
      req.log.error(serviceResult.error.message);
      return res.redirect(PATH_NAMES["500_ERROR"]);
    }

    return res.render("service/go-live/index.njk", {
      serviceId,
      sideNavItems,
      serviceName: serviceResult.value!.name,
    });
  };
};
