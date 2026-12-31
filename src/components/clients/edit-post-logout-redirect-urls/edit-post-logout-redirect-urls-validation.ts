import type { Request } from "express";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import { ValidationChainFunc } from "../../../types.js";
import { postLogoutRedirectUrlsFieldValidator } from "../../../validation/client-question-field-validators.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const validateEditPostLogoutRedirectUrlsRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "clients/edit-post-logout-redirect-urls/index.njk",
        postLogoutRedirectUrlsFieldValidator,
        postValidationLocals
      ),
    ];
  };

const postValidationLocals = (req: Request): Record<string, unknown> => {
  let postLogoutRedirectUrls: string[] = [];
  if (req.body && req.body[FORM_FIELDS.postLogoutRedirectUrls]) {
    postLogoutRedirectUrls = Array.isArray(
      req.body[FORM_FIELDS.postLogoutRedirectUrls]
    )
      ? req.body[FORM_FIELDS.postLogoutRedirectUrls]
      : [req.body[FORM_FIELDS.postLogoutRedirectUrls]];
  }
  return {
    postLogoutRedirectUrls,
  };
};
