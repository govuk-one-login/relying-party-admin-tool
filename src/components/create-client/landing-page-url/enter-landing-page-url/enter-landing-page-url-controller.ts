import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientEnterLandingPageUrlGet = (): ExpressRouteFunc => {
  return async (_req: Request, res: Response) => {
    res.render(
      "create-client/landing-page-url/enter-landing-page-url/index.njk"
    );
  };
};

export const createClientEnterLandingPageUrlPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    req.session.newClientConfig = {
      ...req.session.newClientConfig,
      landingPageUrl: req.body[FORM_FIELDS.landingPageUrl],
    };
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  };
};
