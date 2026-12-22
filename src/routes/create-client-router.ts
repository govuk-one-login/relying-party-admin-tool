import express from "express";
import { PATH_NAMES } from "../app.constants.js";
import {
  createClientStartGet,
  createClientStartPost,
} from "../components/create-client/create-client-controller.js";
import {
  createClientEnterClientNameGet,
  createClientEnterClientNamePost,
} from "../components/create-client/client-name/enter-client-name/enter-client-name-controller.js";
import {
  validateCreateClientEditClientNameRequest,
  validateCreateClientEnterClientNameRequest,
} from "../components/create-client/client-name/validation.js";
import {
  createClientSelectClientAuthenticationGet,
  createClientSelectClientAuthenticationPost,
} from "../components/create-client/client-authentication-method/select-client-authentication-method/select-client-authentication-method-controller.js";
import {
  validateCreateClientEditClientAuthenticationRequest,
  validateCreateClientSelectClientAuthenticationRequest,
} from "../components/create-client/client-authentication-method/validation.js";
import {
  createClientEnterRedirectUrlsGet,
  createClientEnterRedirectUrlsPost,
} from "../components/create-client/redirect-urls/enter-redirect-urls/enter-redirect-urls-controller.js";
import {
  validateCreateClientEditRedirectUrlsRequest,
  validateCreateClientEnterRedirectUrlsRequest,
} from "../components/create-client/redirect-urls/validation.js";
import {
  createClientSelectScopesGet,
  createClientSelectScopesPost,
} from "../components/create-client/scopes/select-scopes/select-scopes-controller.js";
import {
  validateCreateClientEditScopesRequest,
  validateCreateClientSelectScopesRequest,
} from "../components/create-client/scopes/validation.js";
import {
  createClientIsIdentityVerificationSupportedGet,
  createClientIsIdentityVerificationSupportedPost,
} from "../components/create-client/support-identity-verification/support-identity-verification/support-identity-verification-controller.js";
import {
  validateCreateClientEditIsIdentityVerificationSupportedRequest,
  validateCreateClientIsIdentityVerificationSupportedRequest,
} from "../components/create-client/support-identity-verification/validation.js";
import {
  createClientSelectClaimsGet,
  createClientSelectClaimsPost,
} from "../components/create-client/claims/select-claims/select-claims-controller.js";
import {
  validateCreateClientEditClaimsRequest,
  validateCreateClientSelectClaimsRequest,
} from "../components/create-client/claims/validation.js";
import {
  createClientEnterLandingPageUrlGet,
  createClientEnterLandingPageUrlPost,
} from "../components/create-client/landing-page-url/enter-landing-page-url/enter-landing-page-url-controller.js";
import {
  validateCreateClientEditLandingPageUrlRequest,
  validateCreateClientEnterLandingPageUrlRequest,
} from "../components/create-client/landing-page-url/validation.js";
import {
  createClientSummaryGet,
  createClientSummaryPost,
} from "../components/create-client/summary/summary-controller.js";
import { validateCreateClientRequest } from "../components/create-client/summary/summary-validation.js";
import {
  createClientEditClientNameGet,
  createClientEditClientNamePost,
} from "../components/create-client/client-name/edit-client-name/edit-client-name-controller.js";
import {
  createClientEditClientAuthenticationGet,
  createClientEditClientAuthenticationPost,
} from "../components/create-client/client-authentication-method/edit-client-authentication-method/edit-client-authentication-method-controller.js";
import {
  createClientEditRedirectUrlsGet,
  createClientEditRedirectUrlsPost,
} from "../components/create-client/redirect-urls/edit-redirect-urls/edit-redirect-urls-controller.js";
import { requirePermission } from "../middleware/permissions-check-middleware.js";
import { UserPermission } from "../models/permissions.js";
import {
  createClientSelectLevelsOfConfidenceGet,
  createClientSelectLevelsOfConfidencePost,
} from "../components/create-client/select-levels-of-confidence/select-levels-of-confidence-controller.js";
import { validateCreateClientSelectLevelsOfConfidenceRequest } from "../components/create-client/select-levels-of-confidence/select-levels-of-confidence-validation.js";
import {
  createClientEditScopesGet,
  createClientEditScopesPost,
} from "../components/create-client/scopes/edit-scopes/edit-scopes-controller.js";
import { serviceExistsMiddleware } from "../middleware/check-service-exists-middleware.js";
import { ClientRegistryService } from "../api/client-registry-service.js";
import { isDeployedEnv } from "../config.js";
import { InMemoryClientStorage } from "../adapters/in-memory-client-storage.js";
import { ApiClientStorageService } from "../adapters/api-client-storage-service.js";
import { createClientSuccessGet } from "../components/create-client/success/success-controller.js";
import {
  createClientEditIsIdentityVerificationSupportedGet,
  createClientEditIsIdentityVerificationSupportedPost,
} from "../components/create-client/support-identity-verification/edit-support-identity-verification/edit-support-identity-verification-controller.js";
import {
  createClientEditClaimsGet,
  createClientEditClaimsPost,
} from "../components/create-client/claims/edit-claims/select-claims-controller.js";
import {
  createClientEditLandingPageUrlGet,
  createClientEditLandingPageUrlPost,
} from "../components/create-client/landing-page-url/edit-landing-page-url/edit-landing-page-url-controller.js";

const router = express.Router();

router.use(
  PATH_NAMES.CREATE_CLIENT,
  serviceExistsMiddleware,
  requirePermission(UserPermission.WRITER_INT)
);

router.get(PATH_NAMES.CREATE_CLIENT, createClientStartGet());

router.post(PATH_NAMES.CREATE_CLIENT, createClientStartPost());

router.get(
  PATH_NAMES.CREATE_CLIENT_ENTER_CLIENT_NAME,
  createClientEnterClientNameGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_ENTER_CLIENT_NAME,
  validateCreateClientEnterClientNameRequest(),
  createClientEnterClientNamePost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_EDIT_CLIENT_NAME,
  createClientEditClientNameGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_CLIENT_NAME,
  validateCreateClientEditClientNameRequest(),
  createClientEditClientNamePost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_SELECT_CLIENT_AUTHENTICATION,
  createClientSelectClientAuthenticationGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_SELECT_CLIENT_AUTHENTICATION,
  validateCreateClientSelectClientAuthenticationRequest(),
  createClientSelectClientAuthenticationPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_EDIT_CLIENT_AUTHENTICATION,
  createClientEditClientAuthenticationGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_CLIENT_AUTHENTICATION,
  validateCreateClientEditClientAuthenticationRequest(),
  createClientEditClientAuthenticationPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_ENTER_REDIRECT_URLS,
  createClientEnterRedirectUrlsGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_ENTER_REDIRECT_URLS,
  validateCreateClientEnterRedirectUrlsRequest(),
  createClientEnterRedirectUrlsPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_EDIT_REDIRECT_URLS,
  createClientEditRedirectUrlsGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_REDIRECT_URLS,
  validateCreateClientEditRedirectUrlsRequest(),
  createClientEditRedirectUrlsPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES,
  createClientSelectScopesGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_SELECT_SCOPES,
  validateCreateClientSelectScopesRequest(),
  createClientSelectScopesPost()
);

router.get(PATH_NAMES.CREATE_CLIENT_EDIT_SCOPES, createClientEditScopesGet());

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_SCOPES,
  validateCreateClientEditScopesRequest(),
  createClientEditScopesPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
  createClientIsIdentityVerificationSupportedGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_IDENTITY_VERIFICATION_SUPPORT,
  validateCreateClientIsIdentityVerificationSupportedRequest(),
  createClientIsIdentityVerificationSupportedPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT,
  createClientEditIsIdentityVerificationSupportedGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_IDENTITY_VERIFICATION_SUPPORT,
  validateCreateClientEditIsIdentityVerificationSupportedRequest(),
  createClientEditIsIdentityVerificationSupportedPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS,
  createClientSelectClaimsGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS,
  validateCreateClientSelectClaimsRequest(),
  createClientSelectClaimsPost()
);

router.get(PATH_NAMES.CREATE_CLIENT_EDIT_CLAIMS, createClientEditClaimsGet());

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_CLAIMS,
  validateCreateClientEditClaimsRequest(),
  createClientEditClaimsPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_ENTER_LANDING_PAGE_URL,
  createClientEnterLandingPageUrlGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_ENTER_LANDING_PAGE_URL,
  validateCreateClientEnterLandingPageUrlRequest(),
  createClientEnterLandingPageUrlPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_EDIT_LANDING_PAGE_URL,
  createClientEditLandingPageUrlGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_EDIT_LANDING_PAGE_URL,
  validateCreateClientEditLandingPageUrlRequest(),
  createClientEditLandingPageUrlPost()
);

router.get(
  PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
  createClientSelectLevelsOfConfidenceGet()
);

router.post(
  PATH_NAMES.CREATE_CLIENT_SELECT_LEVELS_OF_CONFIDENCE,
  validateCreateClientSelectLevelsOfConfidenceRequest(),
  createClientSelectLevelsOfConfidencePost()
);

router.get(PATH_NAMES.CREATE_CLIENT_SUMMARY, createClientSummaryGet());

router.post(
  PATH_NAMES.CREATE_CLIENT_SUMMARY,
  validateCreateClientRequest(),
  createClientSummaryPost(
    new ClientRegistryService(
      !isDeployedEnv()
        ? new InMemoryClientStorage()
        : new ApiClientStorageService()
    )
  )
);

router.get(PATH_NAMES.CREATE_CLIENT_SUCCESS, createClientSuccessGet());

export { router as createClientRouter };
