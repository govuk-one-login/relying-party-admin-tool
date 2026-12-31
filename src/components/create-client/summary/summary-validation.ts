import type { Request } from "express";
import { ValidationChainFunc } from "../../../types.js";
import { validateFieldsMiddleware } from "../../../middleware/form-validation-middleware.js";
import {
  claimsFieldValidator,
  clientAuthenticationMethodSummaryFieldValidator,
  clientNameSummaryFieldValidator,
  clientSecretSummaryFieldValidator,
  jwksUrlSummaryFieldValidator,
  landingPageUrlFieldValidator,
  levelOfConfidenceFieldValidator,
  publicKeySummaryFieldValidator,
  redirectUrlsSummaryFieldValidator,
  scopesSummaryFieldValidator,
  supportIdentityVerificationFieldValidator,
  tokenAuthenticationMethodSummaryFieldValidator,
} from "../../../validation/create-client-summary-field-validators.js";
import { PATH_NAMES } from "../../../app.constants.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { allFields } from "../../../validation/validator.js";

export const validateCreateClientRequest = (): ValidationChainFunc => {
  return [
    validateFieldsMiddleware(
      "create-client/summary/index.njk",
      summaryFieldValidators,
      postValidationLocals
    ),
  ];
};

const summaryFieldValidators = allFields(
  clientNameSummaryFieldValidator,
  clientAuthenticationMethodSummaryFieldValidator,
  jwksUrlSummaryFieldValidator,
  publicKeySummaryFieldValidator,
  clientSecretSummaryFieldValidator,
  tokenAuthenticationMethodSummaryFieldValidator,
  redirectUrlsSummaryFieldValidator,
  scopesSummaryFieldValidator,
  claimsFieldValidator,
  supportIdentityVerificationFieldValidator,
  landingPageUrlFieldValidator,
  levelOfConfidenceFieldValidator
);

const postValidationLocals = (req: Request): Record<string, unknown> => {
  return {
    client: req.session.newClientConfig,
    baseUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT, {
      [":serviceId"]: req.params.serviceId as string,
    }),
  };
};
