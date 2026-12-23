import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { createClientRedirectUrlsPost } from "../shared.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";

export const createClientEditRedirectUrlsGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const redirectUrls = req.session?.newClientConfig?.redirectUrls || [];
    res.render("create-client/redirect-urls/edit-redirect-urls/index.njk", {
      redirectUrls,
      cancelButtonUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
        [":serviceId"]: req.params.serviceId as string,
      }),
    });
  };
};

export const createClientEditRedirectUrlsPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    return createClientRedirectUrlsPost(
      req,
      res,
      PATH_NAMES.CREATE_CLIENT_SUMMARY,
      "create-client/redirect-urls/edit-redirect-urls/index.njk",
      {
        cancelButtonUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
          [":serviceId"]: req.params.serviceId as string,
        }),
      }
    );
  };
};
