import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";

export const editJarValidationRequiredGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-jar-validation-required/index.njk", {
      jarValidationRequired:
        req.session.changedClientConfig?.jarValidationRequired ??
        req.session.currentClientConfig?.jarValidationRequired,
      clientsUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editJarValidationRequiredPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    if (
      req.session.currentClientConfig?.jarValidationRequired !==
      req.body["jar-validation-required"]
    ) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        jarValidationRequired: req.body["jar-validation-required"],
      };
    }
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      })
    );
  };
};
