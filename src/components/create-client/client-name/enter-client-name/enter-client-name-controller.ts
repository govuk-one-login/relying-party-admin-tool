import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientEnterClientNameGet = (): ExpressRouteFunc => {
  return async (_req: Request, res: Response) => {
    res.render("create-client/client-name/enter-client-name/index.njk");
  };
};

export const createClientEnterClientNamePost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    req.session.newClientConfig = {
      ...req.session.newClientConfig,
      clientName: req.body[FORM_FIELDS.clientName],
    };
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SELECT_CLIENT_AUTHENTICATION, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  };
};
