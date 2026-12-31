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
import {
  allFields,
  bodyField,
  FieldValidator,
  optional,
  rule,
  when,
} from "./validator.js";
import {
  notEmptyListValidator,
  productionUrlValidator,
  requiredValidator,
  validUrlValidator,
} from "./shared-validators.js";
import {
  formList,
  formValue,
  formValueOrEmpty,
} from "../helpers/request-helpers.js";
import { FORM_FIELDS, type FormFieldName } from "../models/form-fields.js";

const selectAnOption = (name: FormFieldName): FieldValidator<Request> =>
  bodyField(name, requiredValidator("Select an option"), formValueOrEmpty);

export const backchannelLogoutUrlFieldValidator = bodyField(
  FORM_FIELDS.backchannelLogoutUrl,
  backchannelLogoutUrlValidator,
  formValue
);

export const channelFieldValidator = bodyField(
  FORM_FIELDS.channel,
  allChannelsValidator,
  formValueOrEmpty
);

const clientAuthenticationMethodInputFieldValidator = bodyField(
  FORM_FIELDS.clientAuthenticationMethod,
  requiredValidator("Choose a client authentication method"),
  formValueOrEmpty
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

export const clientAuthenticationInputFieldValidatorChain = allFields(
  clientAuthenticationMethodInputFieldValidator,
  clientAuthenticationJwksUrlInputFieldValidator,
  clientAuthenticationPublicKeyInputFieldValidator,
  clientAuthenticationClientSecretInputFieldValidator
);

export const clientNameInputFieldValidator = bodyField(
  FORM_FIELDS.clientName,
  clientNameValidator,
  formValueOrEmpty
);

export const claimsFieldValidator = bodyField(
  FORM_FIELDS.selectedClaims,
  validClaimsValidator,
  formList
);

export const supportIdentityVerificationFieldValidator = bodyField(
  FORM_FIELDS.supportIdentityVerification,
  requiredValidator("Choose an option to support identity verification or not"),
  formValueOrEmpty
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

export const idTokenSigningAlgorithmFieldValidator = bodyField(
  FORM_FIELDS.idTokenSigningAlgorithm,
  idTokenSigningAlgorithmValidator,
  formValueOrEmpty
);

export const isActiveFieldValidator = selectAnOption(FORM_FIELDS.isActive);

export const jarValidationRequiredFieldValidator = selectAnOption(
  FORM_FIELDS.jarValidationRequired
);

export const landingPageUrlFieldValidator = bodyField(
  FORM_FIELDS.landingPageUrl,
  optional(
    validUrlValidator("landing page URL").and(
      productionUrlValidator("landing page URL")
    )
  ),
  formValue
);

export const maxAgeEnabledFieldValidator = selectAnOption(
  FORM_FIELDS.maxAgeEnabled
);

export const permitMissingNonceFieldValidator = selectAnOption(
  FORM_FIELDS.permitMissingNonce
);

export const pkceEnforcedFieldValidator = selectAnOption(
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

export const rateLimitFieldValidator = bodyField(
  FORM_FIELDS.rateLimit,
  rateLimitValidator,
  formValue
);

export const scopesFieldValidator = bodyField(
  FORM_FIELDS.selectedScopes,
  validScopesValidator,
  formList
);

export const allScopesFieldValidator = bodyField(
  FORM_FIELDS.selectedScopes,
  allScopesValidator,
  formList
);

export const sectorIdentifierUriFieldValidator = bodyField(
  FORM_FIELDS.sectorIdentifierUri,
  sectorIdentifierUriValidator,
  formValueOrEmpty
);

export const serviceTypeFieldValidator = bodyField(
  FORM_FIELDS.serviceType,
  serviceTypeValidator,
  formValueOrEmpty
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
