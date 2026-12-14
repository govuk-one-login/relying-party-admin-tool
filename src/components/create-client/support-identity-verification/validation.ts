import { ValidationChainFunc } from "../../../types.js";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import {
  createClientSupportIdentityVerificationFieldValidator,
  supportIdentityVerificationFieldValidator,
} from "../../../validation/client-question-field-validators.js";

export const validateCreateClientIdentityVerificationSupportedRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/support-identity-verification/support-identity-verification/index.njk",
        createClientSupportIdentityVerificationFieldValidator
      ),
    ];
  };

export const validateCreateClientEditIdentityVerificationSupportedRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/support-identity-verification/edit-support-identity-verification/index.njk",
        supportIdentityVerificationFieldValidator
      ),
    ];
  };
