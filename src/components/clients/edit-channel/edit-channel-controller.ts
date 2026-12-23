import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";

export const editChannelGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("clients/edit-channel/index.njk", {
      channel:
        req.session.changedClientConfig?.channel ??
        req.session.currentClientConfig?.channel,
      clientsUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
        [":clientId"]: req.params.clientId as string,
      }),
    });
  };
};

export const editChannelPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    if (req.session.currentClientConfig?.channel !== req.body["channel"]) {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        channel: req.body["channel"],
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
