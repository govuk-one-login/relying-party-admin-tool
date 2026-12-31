import type { Request } from "express";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import { ValidationChainFunc } from "../../../types.js";
import { redirectUrlsFieldValidator } from "../../../validation/client-question-field-validators.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const validateCreateClientEnterRedirectUrlsRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/redirect-urls/enter-redirect-urls/index.njk",
        redirectUrlsFieldValidator,
        postValidationLocals
      ),
    ];
  };

export const validateCreateClientEditRedirectUrlsRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/redirect-urls/edit-redirect-urls/index.njk",
        redirectUrlsFieldValidator,
        postValidationLocals
      ),
    ];
  };

const postValidationLocals = (req: Request): Record<string, unknown> => {
  let redirectUrls: string[] = [];
  if (req.body && req.body[FORM_FIELDS.redirectUrls]) {
    redirectUrls = Array.isArray(req.body[FORM_FIELDS.redirectUrls])
      ? req.body[FORM_FIELDS.redirectUrls]
      : [req.body[FORM_FIELDS.redirectUrls]];
  }
  return {
    redirectUrls,
  };
};
