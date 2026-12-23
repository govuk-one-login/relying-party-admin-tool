import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";

export const editBackchannelLogoutUrlGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-backchannel-logout-url/index.njk", {
      backchannelLogoutUrl:
        req.session.changedClientConfig?.backchannelLogoutUrl ??
        req.session.currentClientConfig?.backChannelLogoutUri,
      clientsUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editBackchannelLogoutUrlPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    if (
      req.session.currentClientConfig?.backChannelLogoutUri !==
      req.body["backchannel-logout-url"]
    ) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        backchannelLogoutUrl: req.body["backchannel-logout-url"] ?? null,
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
