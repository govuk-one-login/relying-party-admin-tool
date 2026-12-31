import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const editRedirectUrlsGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const redirectUrls =
      req.session.changedClientConfig?.redirectUrls ??
      req.session.currentClientConfig?.redirectUrls;
    res.render("clients/edit-redirect-urls/index.njk", {
      redirectUrls,
    });
  };
};

export const editRedirectUrlsPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const action = req.body[FORM_FIELDS.action];
    const redirectUrlInput = req.body[FORM_FIELDS.redirectUrlInput];
    let redirectUrls: string[] = [];
    if (req.body[FORM_FIELDS.redirectUrls]) {
      redirectUrls = Array.isArray(req.body[FORM_FIELDS.redirectUrls])
        ? req.body[FORM_FIELDS.redirectUrls]
        : [req.body[FORM_FIELDS.redirectUrls]];
    }

    if (action === "add") {
      redirectUrls.push(redirectUrlInput.trim());
      return res.render("clients/edit-redirect-urls/index.njk", {
        redirectUrls,
      });
    }

    if (action && action.startsWith("delete-")) {
      const indexToDelete = parseInt(action.split("-")[1], 10);
      redirectUrls.splice(indexToDelete, 1);
      return res.render("clients/edit-redirect-urls/index.njk", {
        redirectUrls,
      });
    }

    if (action === "continue") {
      req.session.newClientConfig = {
        ...req.session.newClientConfig,
        redirectUrls,
      };
      return saveSessionAndRedirect(
        req,
        res,
        populateUrlRoute(PATH_NAMES.CLIENT, {
          [":serviceId"]: req.params.serviceId as string,
          [":clientId"]: req.params.clientId as string,
        })
      );
    }
  };
};
