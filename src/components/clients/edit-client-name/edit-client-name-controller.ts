import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";

export const editClientNameGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-client-name/index.njk", {
      clientName:
        req.session.changedClientConfig?.clientName ??
        req.session.currentClientConfig?.clientName,
      cancelButtonUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editClientNamePost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    if (
      req.session.currentClientConfig?.clientName !== req.body["client-name"]
    ) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        clientName: req.body["client-name"],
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
