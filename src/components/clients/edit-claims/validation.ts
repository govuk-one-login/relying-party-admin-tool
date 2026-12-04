import { ValidationChainFunc } from "../../../types.js";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import { claimsFieldValidator } from "../../../validation/client-question-field-validators.js";

export const validateEditClaimsRequest = (): ValidationChainFunc => {
  return [
    validateFieldsMiddleware(
      "clients/edit-claims/index.njk",
      claimsFieldValidator
    ),
  ];
};
