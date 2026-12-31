import type { Request } from "express";
import {
  clientNameValidator,
  jwksUrlValidator,
  publicKeyValidator,
  validClaimsValidator,
  validScopesValidator,
  redirectUrlValidator,
  idTokenSigningAlgorithmValidator,
  postLogoutRedirectUrlValidator,
  serviceTypeValidator,
  sectorIdentifierUriValidator,
  backchannelLogoutUrlValidator,
  allChannelsValidator,
  validLevelOfConfidenceValidator,
  allScopesValidator,
  rateLimitValidator,
} from "./shared-client-validators.js";
import { FieldValidator, optional, rule, when } from "./validator.js";
import {
  notEmptyListValidator,
  productionUrlValidator,
  requiredValidator,
  validUrlValidator,
} from "./shared-validators.js";
import { formList, formValue } from "../helpers/request-helpers.js";
import { FORM_FIELDS } from "../models/form-fields.js";

export const backchannelLogoutUrlFieldValidator = new FieldValidator(
  backchannelLogoutUrlValidator.adaptedFrom((req: Request) =>
    formValue(req, FORM_FIELDS.backchannelLogoutUrl)
  ),
  FORM_FIELDS.backchannelLogoutUrl
);

export const channelFieldValidator = new FieldValidator(
  allChannelsValidator.adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.channel) ?? ""
  ),
  FORM_FIELDS.channel
);

const clientAuthenticationMethodInputFieldValidator = new FieldValidator(
  requiredValidator("Choose a client authentication method").adaptedFrom(
    (req: Request) =>
      formValue(req, FORM_FIELDS.clientAuthenticationMethod) ?? ""
  ),
  FORM_FIELDS.clientAuthenticationMethod
);

const clientAuthenticationJwksUrlInputFieldValidator = new FieldValidator(
  when(
    (req: Request) =>
      formValue(req, FORM_FIELDS.clientAuthenticationMethod) === "JWKS",
    requiredValidator("Enter a JWKS endpoint URL")
      .and(jwksUrlValidator)
      .adaptedFrom(
        (req: Request) => formValue(req, FORM_FIELDS.jwksEndpoint) ?? ""
      )
  ),
  FORM_FIELDS.jwksEndpoint
);

const clientAuthenticationPublicKeyInputFieldValidator = new FieldValidator(
  when(
    (req: Request) =>
      formValue(req, FORM_FIELDS.clientAuthenticationMethod) === "STATIC",
    requiredValidator("Enter a public key")
      .and(publicKeyValidator)
      .adaptedFrom(
        (req: Request) => formValue(req, FORM_FIELDS.publicKey) ?? ""
      )
  ),
  FORM_FIELDS.publicKey
);

// TODO: add more validation for client secret
const clientAuthenticationClientSecretInputFieldValidator = new FieldValidator(
  when(
    (req: Request) =>
      formValue(req, FORM_FIELDS.clientAuthenticationMethod) ===
      "CLIENT_SECRET",
    requiredValidator("Enter a client secret").adaptedFrom(
      (req: Request) => formValue(req, FORM_FIELDS.clientSecret) ?? ""
    )
  ),
  FORM_FIELDS.clientSecret
);

export const clientAuthenticationInputFieldValidatorChain =
  clientAuthenticationMethodInputFieldValidator
    .and(clientAuthenticationJwksUrlInputFieldValidator)
    .and(clientAuthenticationPublicKeyInputFieldValidator)
    .and(clientAuthenticationClientSecretInputFieldValidator);

export const clientNameInputFieldValidator = new FieldValidator(
  clientNameValidator.adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.clientName) ?? ""
  ),
  FORM_FIELDS.clientName
);

export const claimsFieldValidator = new FieldValidator(
  validClaimsValidator.adaptedFrom((req: Request) =>
    formList(req, FORM_FIELDS.selectedClaims)
  ),
  FORM_FIELDS.selectedClaims
);

export const supportIdentityVerificationFieldValidator = new FieldValidator(
  requiredValidator(
    "Choose an option to support identity verification or not"
  ).adaptedFrom(
    (req: Request) =>
      formValue(req, FORM_FIELDS.supportIdentityVerification) ?? ""
  ),
  FORM_FIELDS.supportIdentityVerification
);

export const createClientSupportIdentityVerificationFieldValidator =
  new FieldValidator(
    requiredValidator(
      "Choose an option to support identity verification or not"
    )
      .adaptedFrom(
        (req: Request) =>
          formValue(req, FORM_FIELDS.supportIdentityVerification) ?? ""
      )
      .and(
        when(
          (req: Request) =>
            req.session.newClientConfig?.clientAuthenticationMethod ===
            "CLIENT_SECRET",
          rule(
            (input: string) => input !== "true",
            "Identity verification cannot be supported if client secret is used as authentication method"
          ).adaptedFrom(
            (req: Request) =>
              formValue(req, FORM_FIELDS.supportIdentityVerification) ?? ""
          )
        )
      ),
    FORM_FIELDS.supportIdentityVerification
  );

export const idTokenSigningAlgorithmFieldValidator = new FieldValidator(
  idTokenSigningAlgorithmValidator.adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.idTokenSigningAlgorithm) ?? ""
  ),
  FORM_FIELDS.idTokenSigningAlgorithm
);

export const isActiveFieldValidator = new FieldValidator(
  requiredValidator("Select an option").adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.isActive) ?? ""
  ),
  FORM_FIELDS.isActive
);

export const jarValidationRequiredFieldValidator = new FieldValidator(
  requiredValidator("Select an option").adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.jarValidationRequired) ?? ""
  ),
  FORM_FIELDS.jarValidationRequired
);

export const landingPageUrlFieldValidator = new FieldValidator(
  optional(
    validUrlValidator("landing page URL").and(
      productionUrlValidator("landing page URL")
    )
  ).adaptedFrom((req: Request) => formValue(req, FORM_FIELDS.landingPageUrl)),
  FORM_FIELDS.landingPageUrl
);

export const maxAgeEnabledFieldValidator = new FieldValidator(
  requiredValidator("Select an option").adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.maxAgeEnabled) ?? ""
  ),
  FORM_FIELDS.maxAgeEnabled
);

export const permitMissingNonceFieldValidator = new FieldValidator(
  requiredValidator("Select an option").adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.permitMissingNonce) ?? ""
  ),
  FORM_FIELDS.permitMissingNonce
);

export const pkceEnforcedFieldValidator = new FieldValidator(
  requiredValidator("Select an option").adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.pkceEnforced) ?? ""
  ),
  FORM_FIELDS.pkceEnforced
);

const postLogoutRedirectUrlInputValidator = when(
  (req: Request) => formValue(req, FORM_FIELDS.action) === "add",
  postLogoutRedirectUrlValidator
    .adaptedFrom(
      (req: Request) =>
        formValue(req, FORM_FIELDS.postLogoutRedirectUrlInput) ?? ""
    )
    .and(
      rule((req: Request) => {
        const input = formValue(req, FORM_FIELDS.postLogoutRedirectUrlInput);
        if (
          input !== undefined &&
          formList(req, FORM_FIELDS.postLogoutRedirectUrls).includes(input)
        ) {
          return false;
        }
        return true;
      }, "You have already added this redirect URL")
    )
);

export const postLogoutRedirectUrlsFieldValidator = new FieldValidator(
  postLogoutRedirectUrlInputValidator,
  FORM_FIELDS.postLogoutRedirectUrlInput
);

const redirectUrlInputValidator = when(
  (req: Request) => formValue(req, FORM_FIELDS.action) === "add",
  redirectUrlValidator
    .adaptedFrom(
      (req: Request) => formValue(req, FORM_FIELDS.redirectUrlInput) ?? ""
    )
    .and(
      rule((req: Request) => {
        const input = formValue(req, FORM_FIELDS.redirectUrlInput);
        if (
          input !== undefined &&
          formList(req, FORM_FIELDS.redirectUrls).includes(input)
        ) {
          return false;
        }
        return true;
      }, "You have already added this redirect URL")
    )
);

const redirectUrlTableValidator = when(
  (req: Request) => formValue(req, FORM_FIELDS.action) === "continue",
  notEmptyListValidator("You must have at least one redirect URL").adaptedFrom(
    (req: Request) => formList(req, FORM_FIELDS.redirectUrls)
  )
);

export const redirectUrlsFieldValidator = new FieldValidator(
  redirectUrlInputValidator.and(redirectUrlTableValidator),
  FORM_FIELDS.redirectUrlInput
);

export const rateLimitFieldValidator = new FieldValidator(
  rateLimitValidator.adaptedFrom((req: Request) =>
    formValue(req, FORM_FIELDS.rateLimit)
  ),
  FORM_FIELDS.rateLimit
);

export const scopesFieldValidator = new FieldValidator(
  validScopesValidator.adaptedFrom((req: Request) =>
    formList(req, FORM_FIELDS.selectedScopes)
  ),
  FORM_FIELDS.selectedScopes
);

export const allScopesFieldValidator = new FieldValidator(
  allScopesValidator.adaptedFrom((req: Request) =>
    formList(req, FORM_FIELDS.selectedScopes)
  ),
  FORM_FIELDS.selectedScopes
);

export const sectorIdentifierUriFieldValidator = new FieldValidator(
  sectorIdentifierUriValidator.adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.sectorIdentifierUri) ?? ""
  ),
  FORM_FIELDS.sectorIdentifierUri
);

export const serviceTypeFieldValidator = new FieldValidator(
  serviceTypeValidator.adaptedFrom(
    (req: Request) => formValue(req, FORM_FIELDS.serviceType) ?? ""
  ),
  FORM_FIELDS.serviceType
);

export const selectLevelOfConfidenceFieldValidator = new FieldValidator(
  validLevelOfConfidenceValidator
    .adaptedFrom((req: Request) => formList(req, FORM_FIELDS.selectedLocs))
    .and(
      when(
        (req: Request) =>
          req.session.newClientConfig?.isIdentityVerificationSupported !== true,
        rule(
          (value: string[]) => !value.includes("P1") && !value.includes("P2"),
          "Identity verification must be supported"
        ).adaptedFrom((req: Request) => formList(req, FORM_FIELDS.selectedLocs))
      )
    ),
  FORM_FIELDS.selectedLocs
);
