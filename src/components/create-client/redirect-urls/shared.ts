import type { Request, Response } from "express";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const createClientRedirectUrlsPost = async (
  req: Request,
  res: Response,
  redirectPath: string,
  templatePath: string
): Promise<void> => {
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
    return res.render(templatePath, {
      redirectUrls,
    });
  }

  if (action && action.startsWith("delete-")) {
    const indexToDelete = parseInt(action.split("-")[1], 10);
    redirectUrls.splice(indexToDelete, 1);
    return res.render(templatePath, {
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
      populateUrlRoute(redirectPath, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  }
};
