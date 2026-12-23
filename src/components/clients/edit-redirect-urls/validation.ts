import type { Request } from "express";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import { ValidationChainFunc } from "../../../types.js";
import { redirectUrlsFieldValidator } from "../../../validation/client-question-field-validators.js";
import { PATH_NAMES } from "../../../app.constants.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";

export const validateEditRedirectUrlsRequest = (): ValidationChainFunc => {
  return [
    validateFieldsMiddleware(
      "clients/edit-redirect-urls/index.njk",
      redirectUrlsFieldValidator,
      postValidationLocals
    ),
  ];
};

const postValidationLocals = (req: Request): Record<string, unknown> => {
  let redirectUrls: string[] = [];
  if (req.body && req.body["redirect-urls"]) {
    redirectUrls = Array.isArray(req.body["redirect-urls"])
      ? req.body["redirect-urls"]
      : [req.body["redirect-urls"]];
  }
  return {
    redirectUrls,
    cancelButtonUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
      [":serviceId"]: req.params.serviceId as string,
    }),
  };
};
