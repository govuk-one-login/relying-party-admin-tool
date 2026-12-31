import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const editSectorIdentifierUriGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-sector-identifier-uri/index.njk", {
      sectorIdentifierUri:
        req.session.changedClientConfig?.sectorIdentifierUri ??
        req.session.currentClientConfig?.sectorIdentifierUri,
    });
  };
};

export const editSectorIdentifierUriPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    req.session.changedClientConfig = {
      ...req.session.changedClientConfig,
      sectorIdentifierUri: req.body[FORM_FIELDS.sectorIdentifierUri],
    };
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
