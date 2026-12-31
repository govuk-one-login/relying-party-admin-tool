import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientEditClientNameGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("create-client/client-name/edit-client-name/index.njk", {
      clientName: req.session.newClientConfig?.clientName ?? "",
    });
  };
};

export const createClientEditClientNamePost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    req.session.newClientConfig = {
      ...req.session.newClientConfig,
      clientName: req.body[FORM_FIELDS.clientName],
    };
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  };
};
