import type { Request, Response } from "express";
import { ExpressRouteFunc } from "../../types.js";
import { ClientEnvironment } from "../../models/client-environment.js";
import { permissionsService } from "../../services/permissions-service.js";
import { ClientRegistryApiClientResponse } from "../../models/api.js";
import { PATH_NAMES } from "../../app.constants.js";
import { populateUrlRoute } from "../../utils/populate-url-route.js";

export const viewClientGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const userId = "userId";
    const serviceId = req.params.serviceId as string;
    const clientId = req.params.clientId as string;
    const hasIntegrationWriterPermissions: boolean =
      await permissionsService.checkUserHasWriterPermissions(
        userId,
        serviceId,
        ClientEnvironment.INTEGRATION
      );
    // TODO: get client
    const client: ClientRegistryApiClientResponse = {
      clientName: "test-client",
      clientJwtPublicKeySource: {
        type: "JWKS",
        jwksUrl: "https://example1.com",
      },
      clientTokenAuthMethod: {
        tokenAuthMethod: "private_key_jwt",
      },
      scopes: ["openid", "email"],
      redirectUrls: ["https://example2.com"],
      postLogoutRedirectUrls: [],
      serviceType: "MANDATORY",
      sectorIdentifierUri: "https://example3.com",
      subjectType: "pairwise",
      isActive: true,
      isDeprecated: false,
      cookieConsentShared: false,
      testClient: false,
      jarValidationRequired: false,
      claims: [],
      clientType: "web",
      identityVerificationSupported: false,
      oneLoginService: false,
      idTokenSigningAlgorithm: "ES256",
      smokeTest: false,
      landingPageUrl: undefined,
      clientLoCs: ["P0"],
      permitMissingNonce: false,
      channel: "web",
      maxAgeEnabled: false,
      pkceEnforced: false,
      organisationId: "test-org",
      serviceIntegrationId: "test-service-integration",
      rateLimit: 1,
      clientId: "random-client-id",
      created: "",
      lastModified: "",
    };
    const changedClient = req.session.changedClientConfig;
    res.render("clients/index.njk", {
      client,
      hasIntegrationWriterPermissions,
      changedClient,
      baseUrl: populateUrlRoute(PATH_NAMES.CLIENT, {
        [":serviceId"]: serviceId,
        [":clientId"]: clientId,
      }),
      serviceUrl: populateUrlRoute(PATH_NAMES.SERVICE, {
        [":serviceId"]: serviceId,
      }),
    });
  };
};
