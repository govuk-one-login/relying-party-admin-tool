import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const editPostLogoutRedirectUrlsGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const postLogoutRedirectUrls =
      req.session?.changedClientConfig?.postLogoutRedirectUrls ??
      req.session?.currentClientConfig?.postLogoutRedirectUrls;
    res.render("clients/edit-post-logout-redirect-urls/index.njk", {
      postLogoutRedirectUrls,
    });
  };
};

export const editPostLogoutRedirectUrlsPost = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const action = req.body[FORM_FIELDS.action];
    const postLogoutRedirectUrlInput =
      req.body[FORM_FIELDS.postLogoutRedirectUrlInput];
    let postLogoutRedirectUrls: string[] = [];
    if (req.body[FORM_FIELDS.postLogoutRedirectUrls]) {
      postLogoutRedirectUrls = Array.isArray(
        req.body[FORM_FIELDS.postLogoutRedirectUrls]
      )
        ? req.body[FORM_FIELDS.postLogoutRedirectUrls]
        : [req.body[FORM_FIELDS.postLogoutRedirectUrls]];
    }

    if (action === "add") {
      postLogoutRedirectUrls.push(postLogoutRedirectUrlInput.trim());
      return res.render("clients/edit-post-logout-redirect-urls/index.njk", {
        postLogoutRedirectUrls,
      });
    }

    if (action && action.startsWith("delete-")) {
      const indexToDelete = parseInt(action.split("-")[1], 10);
      postLogoutRedirectUrls.splice(indexToDelete, 1);
      return res.render("clients/edit-post-logout-redirect-urls/index.njk", {
        postLogoutRedirectUrls,
      });
    }

    if (action === "continue") {
      req.session.changedClientConfig = {
        ...req.session.changedClientConfig,
        postLogoutRedirectUrls,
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
