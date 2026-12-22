import { Request, Response, NextFunction } from "express";
import { getOidcConfig } from "../oidc/oidc-client.js";
import {
  buildAuthorizationUrlWithPAR,
  calculatePKCECodeChallenge,
  randomNonce,
  randomPKCECodeVerifier,
  randomState,
} from "openid-client";
import { getOidcCallbackUrl, getOidcScopes } from "../config.js";
import { saveSessionAndRedirect } from "../utils/save-session-and-redirect.js";
import { PATH_NAMES } from "../app.constants.js";
import { Result } from "../models/result.js";

export const checkAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (req.session.isAuthenticated && req.session.userId) {
    // TODO: We will create another middleware to handle token refreshing which will be applied after this middleware
    next();
    return;
  }

  const oidcConfig = await getOidcConfig();

  if (!oidcConfig.success) {
    req.log.error(
      { err: oidcConfig.error, cause: oidcConfig.error.cause },
      "Failed to get OIDC config"
    );
    res.redirect(PATH_NAMES["500_ERROR"]);
    return;
  }

  const state = randomState();
  const codeVerifier = randomPKCECodeVerifier();
  const nonce = randomNonce();
  const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);

  const parRedirectUrl = await Result.tryAsync(() =>
    buildAuthorizationUrlWithPAR(oidcConfig.value, {
      redirect_uri: getOidcCallbackUrl(),
      scope: getOidcScopes().join(" "),
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    })
  );

  if (!parRedirectUrl.success) {
    req.log.error(
      { err: parRedirectUrl.error, cause: parRedirectUrl.error.cause },
      "Failed to generate PAR redirect URL"
    );
    res.redirect(PATH_NAMES["500_ERROR"]);
    return;
  }

  req.session.state = state;
  req.session.nonce = nonce;
  req.session.codeVerifier = codeVerifier;

  return saveSessionAndRedirect(req, res, parRedirectUrl.value.href);
};
