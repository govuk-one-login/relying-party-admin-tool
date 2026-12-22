import "express";
import "express-session";
import { ClientRegistryApiClientResponse } from "../../src/models/api.ts";
import { logger } from "../../src/utils/logger";

declare global {
  namespace Express {
    export interface Locals {
      scriptNonce?: string;
    }

    export interface Request {
      log: logger;
      csrfToken?: () => string;
    }
  }
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
    newClientConfig?: CoreClientConfig;
    changedClientConfig?: CoreClientConfig & AdditionalClientConfig;
    currentClientConfig: ClientRegistryApiClientResponse;
    isAuthenticated: boolean;
    state?: string;
    codeVerifier?: string;
    nonce?: string;
    idToken: string;
  }
}

type CoreClientConfig = {
  clientId?: string;
  clientName?: string;
  redirectUrls?: string[];
  clientAuthenticationMethod?: "JWKS" | "STATIC" | "CLIENT_SECRET";
  clientTokenAuthenticationMethod?: "private_key_jwt" | "client_secret_post";
  clientSecret?: string;
  jwksURL?: string;
  publicKey?: string;
  scopes?: string[];
  identityVerificationSupported?: boolean;
  claims?: string[];
  landingPageUrl?: string;
  locs?: string[];
};

type AdditionalClientConfig = {
  backchannelLogoutUrl?: string;
  channel?: "web" | "generic_app" | "strategic_app";
  idTokenSigningAlgorithm?: "ES256" | "RS256";
  isActive?: boolean;
  jarValidationRequired?: boolean;
  maxAgeEnabled?: boolean;
  permitMissingNonce?: boolean;
  pkceEnforced?: boolean;
  postLogoutRedirectUrls?: string[];
  rateLimit?: number | null;
  sectorIdentifierUri?: string;
  serviceType?: "OPTIONAL" | "MANDATORY";
};
