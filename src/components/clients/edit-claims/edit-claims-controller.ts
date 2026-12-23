import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { getOptionalList } from "../../../helpers/request-helpers.js";

export const editClaimsGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const claims =
      req.session?.changedClientConfig?.claims ??
      req.session?.currentClientConfig?.claims;
    res.render("clients/edit-claims/index.njk", {
      claims,
      cancelButtonUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editClaimsPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const claims = getOptionalList(req.body["selected-claims"]);
    if (req.session.currentClientConfig?.claims !== claims) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        claims,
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
