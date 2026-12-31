import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { getOptionalList } from "../../../../helpers/request-helpers.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientSelectScopesGet = (): ExpressRouteFunc => {
  return async (_req: Request, res: Response) => {
    res.render("create-client/scopes/select-scopes/index.njk");
  };
};

export const createClientSelectScopesPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    let scopes = ["openid"];
    scopes = scopes.concat(
      getOptionalList(req.body[FORM_FIELDS.selectedScopes])
    );
    req.session.newClientConfig = {
      ...req.session.newClientConfig,
      scopes,
    };
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  };
};
