export const PATH_NAMES = {
  ROOT: "/",
  "403_ERROR": "/forbidden",
  "500_ERROR": "/error",
  COOKIES: "/cookies",
  HEALTHCHECK: "/healthcheck",
  CALLBACK: "/callback",
  SERVICES: "/services",
  CREATE_SERVICE: "/services/create",
  SERVICE: "/services/:serviceId",
  GO_LIVE: "/services/:serviceId/go-live",
  CLIENT: "/services/:serviceId/clients/:clientId",
  CREATE_CLIENT: "/services/:serviceId/clients/create",
  CREATE_CLIENT_ENTER_CLIENT_NAME:
    "/services/:serviceId/clients/create/enter-client-name",
  CREATE_CLIENT_EDIT_CLIENT_NAME:
    "/services/:serviceId/clients/create/edit-client-name",
  CREATE_CLIENT_SELECT_CLIENT_AUTHENTICATION:
    "/services/:serviceId/clients/create/select-client-authentication",
  CREATE_CLIENT_EDIT_CLIENT_AUTHENTICATION:
    "/services/:serviceId/clients/create/edit-client-authentication",
  CREATE_CLIENT_ENTER_REDIRECT_URLS:
    "/services/:serviceId/clients/create/enter-redirect-urls",
  CREATE_CLIENT_EDIT_REDIRECT_URLS:
    "/services/:serviceId/clients/create/edit-redirect-urls",
  CREATE_CLIENT_SELECT_SCOPES:
    "/services/:serviceId/clients/create/select-scopes",
  CREATE_CLIENT_EDIT_SCOPES: "/services/:serviceId/clients/create/edit-scopes",
  CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT:
    "/services/:serviceId/clients/create/support-identity-verification",
  CREATE_CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT:
    "/services/:serviceId/clients/create/edit-support-identity-verification",
  CREATE_CLIENT_SELECT_CLAIMS:
    "/services/:serviceId/clients/create/select-claims",
  CREATE_CLIENT_EDIT_CLAIMS: "/services/:serviceId/clients/create/edit-claims",
  CREATE_CLIENT_ENTER_LANDING_PAGE_URL:
    "/services/:serviceId/clients/create/enter-landing-page-url",
  CREATE_CLIENT_EDIT_LANDING_PAGE_URL:
    "/services/:serviceId/clients/create/edit-landing-page-url",
  CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE:
    "/services/:serviceId/clients/create/select-levels-of-confidence",
  CREATE_CLIENT_SUMMARY: "/services/:serviceId/clients/create/summary",
  CREATE_CLIENT_SUCCESS: "/services/:serviceId/clients/create/success",
  CLIENT_EDIT_BASE_URL: "/services/:serviceId/clients/:clientId/edit-{*any}",
  CLIENT_EDIT_BACKCHANNEL_LOGOUT_URL:
    "/services/:serviceId/clients/:clientId/edit-backchannel-logout-url",
  CLIENT_EDIT_CHANNEL: "/services/:serviceId/clients/:clientId/edit-channel",
  CLIENT_EDIT_CLAIMS: "/services/:serviceId/clients/:clientId/edit-claims",
  CLIENT_EDIT_CLIENT_NAME:
    "/services/:serviceId/clients/:clientId/edit-client-name",
  CLIENT_EDIT_ID_TOKEN_SIGNING_ALGORITHM:
    "/services/:serviceId/clients/:clientId/edit-id-token-signing-algorithm",
  CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT:
    "/services/:serviceId/clients/:clientId/edit-support-identity-verification",
  CLIENT_EDIT_IS_ACTIVE:
    "/services/:serviceId/clients/:clientId/edit-is-active",
  CLIENT_EDIT_JAR_VALIDATION_REQUIRED:
    "/services/:serviceId/clients/:clientId/edit-jar-validation-required",
  CLIENT_EDIT_MAX_AGE_ENABLED:
    "/services/:serviceId/clients/:clientId/edit-max-age-enabled",
  CLIENT_EDIT_PERMIT_MISSING_NONCE:
    "/services/:serviceId/clients/:clientId/edit-permit-missing-nonce",
  CLIENT_EDIT_PKCE_ENFORCED:
    "/services/:serviceId/clients/:clientId/edit-pkce-enforced",
  CLIENT_EDIT_POST_LOGOUT_REDIRECT_URLS:
    "/services/:serviceId/clients/:clientId/edit-post-logout-redirect-urls",
  CLIENT_EDIT_RATE_LIMIT:
    "/services/:serviceId/clients/:clientId/edit-rate-limit",
  CLIENT_EDIT_REDIRECT_URLS:
    "/services/:serviceId/clients/:clientId/edit-redirect-urls",
  CLIENT_EDIT_SCOPES: "/services/:serviceId/clients/:clientId/edit-scopes",
  CLIENT_EDIT_SECTOR_IDENTIFIER_URI:
    "/services/:serviceId/clients/:clientId/edit-sector-identifier-uri",
  CLIENT_EDIT_SERVICE_TYPE:
    "/services/:serviceId/clients/:clientId/edit-service-type",
  OIDC_JWKS: "/.well-known/jwks.json",
};

export const HTTP_STATUS_CODES = {
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  OK: 200,
  NO_CONTENT: 204,
  REDIRECT: 303,
};

export const PRODUCT_PAGE_BASE_URL: Record<string, string> = {
  local: "http://localhost:3000",
  dev: "https://development.sign-in.service.gov.uk",
  build: "https://build.sign-in.service.gov.uk",
  staging: "https://staging.sign-in.service.gov.uk",
  integration: "https://integration.sign-in.service.gov.uk",
  production: "https://sign-in.service.gov.uk",
};

export const PROHIBITED_REDIRECT_URI_SCHEMES: string[] = [
  "data",
  "javascript",
  "vbscript",
];

export const PROHIBITED_REDIRECT_URI_QUERY_PARAMETER_NAMES: string[] = [
  "code",
  "state",
  "response",
];

export const VALID_CLAIMS = Object.freeze([
  "https://vocab.account.gov.uk/v1/passport",
  "https://vocab.account.gov.uk/v1/drivingPermit",
  "https://vocab.account.gov.uk/v1/coreIdentityJWT",
  "https://vocab.account.gov.uk/v1/address",
  "https://vocab.account.gov.uk/v1/returnCode",
] as const);

export const VALID_SCOPES = Object.freeze([
  "openid",
  "phone",
  "email",
  "wallet-subject-id",
] as const);

// Only supported for specific RPs
export const ADDITIONAL_VALID_SCOPES = Object.freeze([
  "am",
  "doc-checking-app",
  "govuk-account",
  "offline_access",
] as const);

export const VALID_LOCS = Object.freeze(["P0", "P1", "P2"] as const);

export const ALL_VALID_LOCS = Object.freeze(["P0", "P1", "P2", "P3"] as const);

export const VALID_TOKEN_SIGNING_ALGS = Object.freeze([
  "ES256",
  "RS256",
] as const);

export const VALID_SERVICE_TYPES = Object.freeze([
  "MANDATORY",
  "OPTIONAL",
] as const);

export const VALID_CHANNELS = Object.freeze(["web", "generic_app"] as const);

// Only supported for specific RPs
export const ADDITIONAL_VALID_CHANNELS = Object.freeze([
  "strategic_app",
] as const);

export const VALID_SUBJECT_TYPES = Object.freeze([
  "public",
  "pairwise",
] as const);
export const VALID_CLIENT_TYPES = Object.freeze(["web", "app"] as const);
