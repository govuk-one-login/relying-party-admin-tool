import type { Request } from "express";
import { ValidationChainFunc } from "../../../types.js";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import { clientAuthenticationInputFieldValidatorChain } from "../../../validation/client-question-field-validators.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const validateCreateClientSelectClientAuthenticationRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/client-authentication-method/select-client-authentication-method/index.njk",
        clientAuthenticationInputFieldValidatorChain,
        postValidationLocals
      ),
    ];
  };

export const validateCreateClientEditClientAuthenticationRequest =
  (): ValidationChainFunc => {
    return [
      validateFieldsMiddleware(
        "create-client/client-authentication-method/edit-client-authentication-method/index.njk",
        clientAuthenticationInputFieldValidatorChain,
        postValidationLocals
      ),
    ];
  };

const postValidationLocals = (req: Request): Record<string, unknown> => {
  return {
    clientAuthenticationMethod:
      req.body && req.body[FORM_FIELDS.clientAuthenticationMethod]
        ? req.body[FORM_FIELDS.clientAuthenticationMethod]
        : undefined,
  };
};
