import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";

export const editSectorIdentifierUriGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-sector-identifier-uri/index.njk", {
      sectorIdentifierUri:
        req.session.changedClientConfig?.sectorIdentifierUri ??
        req.session.currentClientConfig?.sectorIdentifierUri,
      clientsUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editSectorIdentifierUriPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    if (
      req.session.currentClientConfig?.sectorIdentifierUri !==
      req.body["sector-identifier-uri"]
    ) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        sectorIdentifierUri: req.body["sector-identifier-uri"],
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
