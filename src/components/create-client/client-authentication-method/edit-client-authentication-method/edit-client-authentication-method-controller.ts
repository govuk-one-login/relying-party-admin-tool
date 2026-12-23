import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";

export const createClientEditClientAuthenticationGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render(
      "create-client/client-authentication-method/edit-client-authentication-method/index.njk",
      {
        clientAuthenticationMethod:
          req.session.newClientConfig?.clientAuthenticationMethod,
        jwksUrl: req.session.newClientConfig?.jwksURL,
        publicKey: req.session.newClientConfig?.publicKey,
        clientSecret: req.session.newClientConfig?.clientSecret,
        cancelButtonUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
          [":serviceId"]: req.params.serviceId as string,
        }),
      }
    );
  };
};

export const createClientEditClientAuthenticationPost =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      if (req.body["client-authentication-method"] === "JWKS") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "JWKS",
          jwksURL: req.body["jwks-endpoint"],
          publicKey: undefined,
          clientSecret: undefined,
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (req.body["client-authentication-method"] === "STATIC") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "STATIC",
          publicKey: req.body["public-key"],
          jwksURL: undefined,
          clientSecret: undefined,
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (req.body["client-authentication-method"] === "CLIENT_SECRET") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "CLIENT_SECRET",
          clientSecret: req.body["client-secret"],
          publicKey: undefined,
          jwksURL: undefined,
          clientTokenAuthenticationMethod: "client_secret_post",
        };
      }

      return saveSessionAndRedirect(
        req,
        res,
        populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
          [":serviceId"]: req.params.serviceId as string,
        })
      );
    };
  };
